package com.hangul30.app;

import android.graphics.Color;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private OnBackInvokedCallback backCallback;
    private BackupBridge backupBridge;
    private SpeechBridge speechBridge;
    private TtsBridge ttsBridge;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applySystemBars();
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            webView.setBackgroundColor(Color.rgb(255, 253, 246));
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            backupBridge = new BackupBridge(this, webView);
            webView.addJavascriptInterface(backupBridge, "H30Native");
            webView.addJavascriptInterface(new H30Db(this), "H30Db");
            speechBridge = new SpeechBridge(this, webView);
            ttsBridge = new TtsBridge(this, webView);
            webView.addJavascriptInterface(speechBridge, "H30Speech");
            webView.addJavascriptInterface(ttsBridge, "H30TTS");
            webView.setWebChromeClient(new H30WebChromeClient(getBridge()));
        }
        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }
    }

    private void applySystemBars() {
        try {
            View decor = getWindow().getDecorView();
            if (Build.VERSION.SDK_INT >= 23) {
                int flags = decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                decor.setSystemUiVisibility(flags);
            }
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decor);
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
            if (Build.VERSION.SDK_INT >= 21) {
                getWindow().setStatusBarColor(Color.rgb(255, 253, 246));
            }
            if (Build.VERSION.SDK_INT >= 26) {
                getWindow().setNavigationBarColor(Color.rgb(255, 253, 246));
            }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applySystemBars();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (speechBridge != null) speechBridge.onPermissionResult(requestCode, grantResults);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (backupBridge != null) backupBridge.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onDestroy() {
        if (speechBridge != null) {
            speechBridge.shutdown();
            speechBridge = null;
        }
        if (ttsBridge != null) {
            ttsBridge.shutdown();
            ttsBridge = null;
        }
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

