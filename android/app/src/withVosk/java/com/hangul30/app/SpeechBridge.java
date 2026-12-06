package com.hangul30.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;

/**
 * 可选的系统语音识别桥：只用于拼读自测的辅助判分。
 * 离线可用性取决于手机是否装了韩语离线识别包；不可用时 Web 端回退到自判。
 */
public class SpeechBridge {
    private static final int REQ_AUDIO = 7301;
    private final Activity activity;
    private final WebView webView;
    private final VoskBridge vosk;
    private SpeechRecognizer recognizer;
    private boolean busy;
    private boolean fallbackTried;
    private boolean awaitingPermission;
    private String pendingLang = "ko-KR";

    public SpeechBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        this.vosk = new VoskBridge(activity, webView);
    }

    @JavascriptInterface
    public String available() {
        try {
            if (SpeechRecognizer.isRecognitionAvailable(activity)) return "yes";
        } catch (Exception ignored) {}
        return vosk.available() ? "yes" : "no";
    }

    @JavascriptInterface
    public String engine() {
        return vosk.available() ? "vosk" : (SpeechRecognizer.isRecognitionAvailable(activity) ? "system" : "none");
    }

    @JavascriptInterface
    public String start(String lang) {
        if (busy) return "busy";
        pendingLang = lang == null || lang.isEmpty() ? "ko-KR" : lang;
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            awaitingPermission = true;
            activity.runOnUiThread(() ->
                    ActivityCompat.requestPermissions(activity, new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO));
            return "permission";
        }
        awaitingPermission = false;
        return startNow(pendingLang);
    }

    private String startNow(String lang) {
        if (!SpeechRecognizer.isRecognitionAvailable(activity)) {
            if (vosk.available()) {
                fallbackTried = true;
                return vosk.start();
            }
            return "unavailable";
        }
        fallbackTried = false;
        final String safeLang = lang == null || lang.isEmpty() ? "ko-KR" : lang;
        activity.runOnUiThread(() -> startInternal(safeLang));
        return "ok";
    }

    public void onPermissionResult(int requestCode, int[] grantResults) {
        if (requestCode != REQ_AUDIO) return;
        boolean granted = grantResults != null && grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED;
        awaitingPermission = false;
        if (!granted) {
            emit(false, "", null, "麦克风权限未开启");
            return;
        }
        activity.runOnUiThread(() -> startNow(pendingLang));
    }

    @JavascriptInterface
    public void stop() {
        awaitingPermission = false;
        vosk.stop();
        activity.runOnUiThread(() -> {
            if (recognizer != null) {
                try { recognizer.stopListening(); } catch (Exception ignored) {}
            }
            busy = false;
        });
    }

    public void shutdown() {
        stop();
        activity.runOnUiThread(() -> {
            if (recognizer != null) {
                try { recognizer.destroy(); } catch (Exception ignored) {}
                recognizer = null;
            }
        });
    }

    private void startInternal(String lang) {
        try {
            if (recognizer == null) {
                recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
                recognizer.setRecognitionListener(new Listener());
            }
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
            }
            busy = true;
            emitStatus("system");
            recognizer.startListening(intent);
        } catch (Exception e) {
            busy = false;
            emit(false, "", null, "start:" + e.getMessage());
        }
    }

    private class Listener implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() {}
        @Override public void onPartialResults(Bundle partialResults) {}
        @Override public void onEvent(int eventType, Bundle params) {}

        @Override
        public void onError(int error) {
            busy = false;
            if (!fallbackTried && vosk.available()) {
                fallbackTried = true;
                String r = vosk.start();
                if ("ok".equals(r) || "permission".equals(r) || "busy".equals(r)) return;
            }
            emit(false, "", null, "error:" + error);
        }

        @Override
        public void onResults(Bundle results) {
            busy = false;
            ArrayList<String> texts = results == null ? null
                    : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (texts == null || texts.isEmpty()) {
                emit(false, "", null, "empty");
                return;
            }
            JSONArray arr = new JSONArray();
            for (String t : texts) arr.put(t);
            emit(true, texts.get(0), arr, "");
        }
    }

    private void emitStatus(String phase) {
        try {
            String js = "window.H30SpeechStatus&&window.H30SpeechStatus('" + phase + "')";
            webView.post(() -> webView.evaluateJavascript(js, null));
        } catch (Exception ignored) {}
    }

    private void emit(boolean ok, String text, JSONArray alternatives, String error) {
        try {
            JSONObject o = new JSONObject();
            o.put("ok", ok);
            o.put("text", text == null ? "" : text);
            o.put("alternatives", alternatives == null ? new JSONArray() : alternatives);
            o.put("error", error == null ? "" : error);
            String js = "window.H30SpeechResult&&window.H30SpeechResult(" + o.toString() + ")";
            webView.post(() -> webView.evaluateJavascript(js, null));
        } catch (Exception ignored) {}
    }
}
