package com.hangul30.app;

import android.app.AlertDialog;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.WebView;
import android.widget.EditText;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;

// 系统 WebView 的 JS 对话框默认使用英文按钮，这里统一成中文。
public class H30WebChromeClient extends BridgeWebChromeClient {
    private final Bridge bridge;

    public H30WebChromeClient(Bridge bridge) {
        super(bridge);
        this.bridge = bridge;
    }

    @Override
    public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
        if (bridge.getActivity().isFinishing()) {
            result.cancel();
            return true;
        }
        new AlertDialog.Builder(view.getContext())
                .setMessage(message)
                .setPositiveButton("知道了", (dialog, which) -> {
                    dialog.dismiss();
                    result.confirm();
                })
                .setOnCancelListener(dialog -> result.cancel())
                .show();
        return true;
    }

    @Override
    public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
        if (bridge.getActivity().isFinishing()) {
            result.cancel();
            return true;
        }
        new AlertDialog.Builder(view.getContext())
                .setMessage(message)
                .setNegativeButton("取消", (dialog, which) -> {
                    dialog.dismiss();
                    result.cancel();
                })
                .setPositiveButton("确定", (dialog, which) -> {
                    dialog.dismiss();
                    result.confirm();
                })
                .setOnCancelListener(dialog -> result.cancel())
                .show();
        return true;
    }

    @Override
    public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
        if (bridge.getActivity().isFinishing()) {
            result.cancel();
            return true;
        }
        final EditText input = new EditText(view.getContext());
        input.setText(defaultValue == null ? "" : defaultValue);
        new AlertDialog.Builder(view.getContext())
                .setMessage(message)
                .setView(input)
                .setNegativeButton("取消", (dialog, which) -> {
                    dialog.dismiss();
                    result.cancel();
                })
                .setPositiveButton("确定", (dialog, which) -> {
                    dialog.dismiss();
                    result.confirm(input.getText().toString());
                })
                .setOnCancelListener(dialog -> result.cancel())
                .show();
        return true;
    }
}
