package com.hangul30.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * 离线韩语识别兜底：APK 自带 Vosk 小模型，不依赖系统是否安装韩语识别服务。
 * 只用于拼读自测辅助判分；识别结果只回传文本，不写学习记录。
 */
public class VoskBridge {
    private static final String ASSET = "vosk-model-small-ko-0.22.zip";
    private static final String DIR = "vosk-model-small-ko-0.22";
    private static final int REQ_AUDIO = 7302;
    private final Activity activity;
    private final WebView webView;
    private static Model sharedModel;
    private static String modelError = "";
    private static boolean modelLoading;
    private volatile boolean running;
    private AudioRecord audioRecord;
    private Thread worker;

    public VoskBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    public boolean available() {
        try {
            activity.getAssets().open(ASSET).close();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public String start() {
        if (!available()) return "unavailable";
        if (running) return "busy";
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            activity.runOnUiThread(() ->
                    ActivityCompat.requestPermissions(activity, new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO));
            return "permission";
        }
        running = true;
        emitStatus("loading");
        worker = new Thread(this::runRecognition, "h30-vosk");
        worker.start();
        return "ok";
    }

    public void stop() {
        running = false;
        AudioRecord r = audioRecord;
        if (r != null) {
            try { r.stop(); } catch (Exception ignored) {}
        }
    }

    private void runRecognition() {
        String text = "";
        String error = "";
        try {
            Model model = ensureModel();
            if (model == null) {
                emit(false, "", modelError.isEmpty() ? "模型加载失败" : modelError);
                return;
            }
            int rate = 16000;
            int min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            if (min <= 0) min = 4096;
            AudioRecord record = new AudioRecord(MediaRecorder.AudioSource.MIC, rate,
                    AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 8192));
            if (record.getState() != AudioRecord.STATE_INITIALIZED) {
                record.release();
                emit(false, "", "麦克风初始化失败");
                return;
            }
            audioRecord = record;
            record.startRecording();
            emitStatus("listening");
            final Handler watchdog = new Handler(Looper.getMainLooper());
            final Runnable deadlineStop = () -> {
                if (!running) return;
                running = false;
                AudioRecord ar = audioRecord;
                if (ar != null) {
                    try { ar.stop(); } catch (Exception ignored) {}
                }
            };
            watchdog.postDelayed(deadlineStop, 12400);
            Recognizer rec = new Recognizer(model, 16000.0f);
            byte[] buf = new byte[4096];
            long deadline = System.currentTimeMillis() + 12000;
            boolean finalised = false;
            try {
                while (running && System.currentTimeMillis() < deadline) {
                    int n = record.read(buf, 0, buf.length);
                    if (n <= 0) continue;
                    if (rec.acceptWaveForm(buf, n)) {
                        text = textOf(rec.getResult());
                        finalised = true;
                        break;
                    }
                }
                if (!finalised) text = textOf(rec.getFinalResult());
            } finally {
                watchdog.removeCallbacks(deadlineStop);
                try { rec.close(); } catch (Exception ignored) {}
            }
        } catch (Throwable e) {
            error = "Vosk:" + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
        } finally {
            running = false;
            AudioRecord r = audioRecord;
            audioRecord = null;
            if (r != null) {
                try { r.stop(); } catch (Exception ignored) {}
                try { r.release(); } catch (Exception ignored) {}
            }
        }
        emitStatus("done");
        if (!error.isEmpty()) emit(false, "", error);
        else if (text == null || text.trim().isEmpty()) emit(false, "", "empty");
        else {
            emit(true, text, "");
        }
    }

    private Model ensureModel() {
        if (sharedModel != null) return sharedModel;
        synchronized (VoskBridge.class) {
            if (sharedModel != null) return sharedModel;
            if (modelLoading) {
                while (modelLoading) {
                    try { Thread.sleep(200); } catch (InterruptedException ignored) {}
                }
                return sharedModel;
            }
            modelLoading = true;
            try {
                File root = new File(activity.getFilesDir(), DIR);
                if (!new File(root, "am").exists() && !new File(root, "conf").exists()) {
                    unzipAsset(root);
                }
                sharedModel = new Model(root.getAbsolutePath());
                modelError = "";
                return sharedModel;
            } catch (Exception e) {
                modelError = "模型:" + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
                return null;
            } finally {
                modelLoading = false;
            }
        }
    }

    private void unzipAsset(File root) throws Exception {
        if (root.exists()) deleteTree(root);
        root.mkdirs();
        try (InputStream in = activity.getAssets().open(ASSET);
             ZipInputStream zin = new ZipInputStream(in)) {
            ZipEntry entry;
            while ((entry = zin.getNextEntry()) != null) {
                String name = entry.getName();
                if (name.startsWith(DIR + "/")) name = name.substring(DIR.length() + 1);
                File out = new File(root, name);
                if (!out.getCanonicalPath().startsWith(root.getCanonicalPath())) {
                    throw new SecurityException("bad zip entry");
                }
                if (entry.isDirectory()) {
                    out.mkdirs();
                    continue;
                }
                File parent = out.getParentFile();
                if (parent != null) parent.mkdirs();
                try (OutputStream os = new FileOutputStream(out)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = zin.read(buf)) > 0) os.write(buf, 0, n);
                }
            }
        }
    }

    private void deleteTree(File f) {
        if (f.isDirectory()) {
            File[] kids = f.listFiles();
            if (kids != null) for (File k : kids) deleteTree(k);
        }
        //noinspection ResultOfMethodCallIgnored
        f.delete();
    }

    private String textOf(String json) {
        try {
            JSONObject o = new JSONObject(json == null ? "{}" : json);
            return o.optString("text", "");
        } catch (Exception e) {
            return "";
        }
    }

    private void emitStatus(String phase) {
        try {
            String js = "window.H30SpeechStatus&&window.H30SpeechStatus('" + phase + "')";
            webView.post(() -> webView.evaluateJavascript(js, null));
        } catch (Exception ignored) {}
    }

    private void emit(boolean ok, String text, String error) {
        JSONArray arr = new JSONArray();
        if (ok && text != null && !text.isEmpty()) arr.put(text);
        try {
            JSONObject o = new JSONObject();
            o.put("ok", ok);
            o.put("text", text == null ? "" : text);
            o.put("alternatives", arr);
            o.put("error", error == null ? "" : error);
            o.put("engine", "vosk");
            String js = "window.H30SpeechResult&&window.H30SpeechResult(" + o.toString() + ")";
            webView.post(() -> webView.evaluateJavascript(js, null));
        } catch (Exception ignored) {}
    }
}
