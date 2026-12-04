package com.hangul30.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

public class BackupBridge {
    private final MainActivity activity;

    BackupBridge(MainActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public void saveBackup(String filename, String base64, String mime) {
        try {
            WebView webView = activity.getBridge().getWebView();
            String url = webView == null ? null : webView.getUrl();
            if (url == null || !(url.startsWith("https://localhost") || url.startsWith("file://"))) {
                return;
            }
            String safe = filename == null ? "hangul30-backup.h30" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
            File dir = new File(activity.getCacheDir(), "exports");
            if (!dir.exists() && !dir.mkdirs()) throw new IOException("cannot create export dir");
            File file = new File(dir, safe);
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(bytes);
            }
            Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.putExtra(Intent.EXTRA_SUBJECT, safe);
            send.setClipData(ClipData.newRawUri(safe, uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.runOnUiThread(() -> {
                try {
                    activity.startActivity(Intent.createChooser(send, "保存或分享备份"));
                } catch (Exception e) {
                    Toast.makeText(activity, "没有可用的保存/分享应用", Toast.LENGTH_LONG).show();
                }
            });
        } catch (Exception e) {
            activity.runOnUiThread(() -> Toast.makeText(activity, "备份写入失败：" + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }
}
