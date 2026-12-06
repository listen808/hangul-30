package com.hangul30.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * 备份导出走系统「另存为」：用户选好位置并真正写入后才通知 Web 层清除备份提醒。
 * 取消或失败只回调 false，不把提醒误清掉。
 */
public class BackupBridge {
    private static final int REQ_SAVE = 7401;

    private final MainActivity activity;
    private final WebView webView;
    private File pendingFile;
    private String pendingMime = "application/octet-stream";
    private String pendingName = "hangul30-backup.h30";

    BackupBridge(MainActivity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    @JavascriptInterface
    public void saveBackup(String filename, String base64, String mime) {
        try {
            String safe = filename == null ? "hangul30-backup.h30" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
            File dir = new File(activity.getCacheDir(), "exports");
            if (!dir.exists() && !dir.mkdirs()) throw new IOException("cannot create export dir");
            File file = new File(dir, safe);
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(bytes);
            }
            pendingFile = file;
            pendingMime = mime == null || mime.isEmpty() ? "application/octet-stream" : mime;
            pendingName = safe;
            activity.runOnUiThread(() -> {
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                create.addCategory(Intent.CATEGORY_OPENABLE);
                create.setType(pendingMime);
                create.putExtra(Intent.EXTRA_TITLE, pendingName);
                try {
                    activity.startActivityForResult(create, REQ_SAVE);
                } catch (Exception e) {
                    sharePending();
                }
            });
        } catch (Exception e) {
            notifyDone(false);
            activity.runOnUiThread(() ->
                    Toast.makeText(activity, "备份写入失败：" + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != REQ_SAVE) return;
        File file = pendingFile;
        if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null || file == null) {
            pendingFile = null;
            if (file != null) file.delete();
            notifyDone(false);
            return;
        }
        Uri target = data.getData();
        new Thread(() -> {
            boolean ok = false;
            try (InputStream in = new FileInputStream(file);
                 OutputStream out = activity.getContentResolver().openOutputStream(target, "wt")) {
                if (out == null) throw new IOException("cannot open target");
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                ok = true;
            } catch (Exception ignored) {
            } finally {
                pendingFile = null;
                file.delete();
            }
            if (!ok) {
                activity.runOnUiThread(() ->
                        Toast.makeText(activity, "备份保存失败，请重试", Toast.LENGTH_LONG).show());
            }
            notifyDone(ok);
        }, "h30-backup-save").start();
    }

    private void sharePending() {
        File file = pendingFile;
        if (file == null) {
            notifyDone(false);
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(pendingMime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.putExtra(Intent.EXTRA_SUBJECT, pendingName);
            send.setClipData(ClipData.newRawUri(pendingName, uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.startActivity(Intent.createChooser(send, "保存或分享备份"));
            notifyDone(true);
        } catch (Exception e) {
            notifyDone(false);
            Toast.makeText(activity, "没有可用的保存/分享应用", Toast.LENGTH_LONG).show();
        }
    }

    private void notifyDone(boolean ok) {
        try {
            String js = "window.H30BackupDone&&window.H30BackupDone(" + (ok ? "true" : "false") + ")";
            webView.post(() -> webView.evaluateJavascript(js, null));
        } catch (Exception ignored) {}
    }
}
