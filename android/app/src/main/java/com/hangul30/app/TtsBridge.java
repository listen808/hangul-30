package com.hangul30.app;

import android.app.Activity;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import java.util.Locale;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Android WebView 没有 window.speechSynthesis，这里用系统 TextToSpeech 补韩语朗读。
 * 只服务没有离线 MP3 的短文本；有 MP3 时 Web 层仍优先播放离线音频。
 */
public class TtsBridge implements TextToSpeech.OnInitListener {
    private final Activity activity;
    private final WebView webView;
    private final AtomicInteger seq = new AtomicInteger();
    private volatile TextToSpeech tts;
    private volatile boolean ready;
    private volatile boolean korean;
    private volatile String currentId;

    public TtsBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
        activity.runOnUiThread(() -> {
            try {
                tts = new TextToSpeech(activity.getApplicationContext(), this);
            } catch (Throwable e) {
                ready = true;
                korean = false;
            }
        });
    }

    @Override
    public void onInit(int status) {
        TextToSpeech engine = tts;
        if (status != TextToSpeech.SUCCESS || engine == null) {
            ready = true;
            korean = false;
            notifyReady();
            return;
        }
        int result = engine.setLanguage(Locale.KOREAN);
        korean = result >= TextToSpeech.LANG_AVAILABLE;
        try {
            engine.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
        } catch (Throwable ignored) {}
        try {
            engine.setSpeechRate(0.92f);
            engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override
                public void onStart(String utteranceId) {}

                @Override
                public void onDone(String utteranceId) {
                    finish(utteranceId);
                }

                @Override
                public void onError(String utteranceId) {
                    finish(utteranceId);
                }

                @Override
                public void onError(String utteranceId, int errorCode) {
                    finish(utteranceId);
                }
            });
        } catch (Throwable ignored) {}
        ready = true;
        notifyReady();
    }

    @JavascriptInterface
    public String available() {
        if (tts == null || !ready) return "loading";
        return korean ? "yes" : "no";
    }

    @JavascriptInterface
    public String speak(String text, float rate) {
        TextToSpeech engine = tts;
        if (engine == null || !ready) return "!loading";
        if (!korean) return "!nokorean";
        String clean = text == null ? "" : text.replace("“", "").replace("”", "").replace("\"", "").trim();
        if (clean.isEmpty()) return "!empty";
        String utteranceId = "h30-" + seq.incrementAndGet();
        currentId = utteranceId;
        final float safeRate = Math.max(0.6f, Math.min(1.4f, rate));
        activity.runOnUiThread(() -> {
            try {
                engine.setSpeechRate(safeRate);
                int result = engine.speak(clean, TextToSpeech.QUEUE_FLUSH, (Bundle) null, utteranceId);
                if (result == TextToSpeech.ERROR) finishSoon(utteranceId);
            } catch (Throwable e) {
                finishSoon(utteranceId);
            }
        });
        return utteranceId;
    }

    @JavascriptInterface
    public void stop() {
        String id = currentId;
        currentId = null;
        TextToSpeech engine = tts;
        if (engine != null) {
            try { engine.stop(); } catch (Throwable ignored) {}
        }
        if (id != null) finish(id);
    }

    public void shutdown() {
        stop();
        TextToSpeech engine = tts;
        tts = null;
        if (engine != null) {
            try { engine.shutdown(); } catch (Throwable ignored) {}
        }
    }

    private void finish(String utteranceId) {
        if (utteranceId != null && utteranceId.equals(currentId)) currentId = null;
        try {
            webView.post(() -> webView.evaluateJavascript(
                    "window.H30TtsDone&&window.H30TtsDone('" + utteranceId + "')", null));
        } catch (Throwable ignored) {}
    }

    private void finishSoon(String utteranceId) {
        if (utteranceId != null && utteranceId.equals(currentId)) currentId = null;
        try {
            webView.postDelayed(() -> webView.evaluateJavascript(
                    "window.H30TtsDone&&window.H30TtsDone('" + utteranceId + "')", null), 120);
        } catch (Throwable ignored) {}
    }

    private void notifyReady() {
        try {
            webView.post(() -> webView.evaluateJavascript(
                    "window.H30TtsReady&&window.H30TtsReady(" + (korean ? "true" : "false") + ")", null));
        } catch (Throwable ignored) {}
    }
}
