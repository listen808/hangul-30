package com.hangul30.app;

import android.content.Context;
import android.graphics.Rect;
import android.os.Bundle;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  private boolean imeVisible = false;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    final View root = getWindow().getDecorView();
    root.getViewTreeObserver().addOnGlobalLayoutListener(new ViewTreeObserver.OnGlobalLayoutListener() {
      @Override
      public void onGlobalLayout() {
        Rect rect = new Rect();
        root.getWindowVisibleDisplayFrame(rect);
        float density = getResources().getDisplayMetrics().density;
        imeVisible = (root.getHeight() - rect.bottom) > density * 100;
      }
    });
  }

  // 硬件返回与预测性返回都走这里：先关系统输入法，再交给 Web 内 h30HandleBack 处理弹层与页面层级；根页返回 false 才 finish。
  @Override
  public void onBackPressed() {
    if (imeVisible) {
      InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
      if (imm != null) {
        View target = getCurrentFocus();
        if (target == null && getBridge() != null) target = getBridge().getWebView();
        if (target != null) imm.hideSoftInputFromWindow(target.getWindowToken(), 0);
      }
      return;
    }
    WebView webView = getBridge() != null ? getBridge().getWebView() : null;
    if (webView == null) {
      super.onBackPressed();
      return;
    }
    webView.evaluateJavascript("(function(){try{return window.h30HandleBack?String(!!window.h30HandleBack()):'false'}catch(e){return 'true'}})()", value -> {
      if ("false".equals(value)) finish();
    });
  }
}
