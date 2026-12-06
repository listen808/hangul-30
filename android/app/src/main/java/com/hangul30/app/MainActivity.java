package com.hangul30.app;

import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private OnBackInvokedCallback backCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            webView.addJavascriptInterface(new BackupBridge(this), "H30Native");
            webView.addJavascriptInterface(new H30Db(this), "H30Db");
            webView.addJavascriptInterface(new SpeechBridge(this, webView), "H30Speech");
            webView.addJavascriptInterface(new TtsBridge(this, webView), "H30TTS");
            webView.setWebChromeClient(new H30WebChromeClient(getBridge()));
        }
        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }
    }

    @Override
    public void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
            backCallback = null;
        }
        super.onDestroy();
    }

    // Web 层会先把二级页退回上一页；只有根页返回 false 时才真正退出。
    private void handleBack() {
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){try{return window.h30HandleBack&&window.h30HandleBack()?1:0}catch(e){return 0}})()",
                value -> {
                    if (!"1".equals(value)) runOnUiThread(this::finish);
                });
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }
}

