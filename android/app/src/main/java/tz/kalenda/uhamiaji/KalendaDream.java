package tz.kalenda.uhamiaji;

import android.annotation.SuppressLint;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.service.dreams.DreamService;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

/**
 * Screen saver ya Android (Daydream): simu ikiwa kwenye chaji au kwenye kituo (dock),
 * Kalenda ya Mjue Jirani Yako inaonekana kwenye skrini nzima. Inatumia anwani ile ile
 * (https://localhost) ya app ili kusoma kazi, alarm na mipangilio uliyoweka.
 */
public class KalendaDream extends DreamService {
    private WebView web;
    private long startedAt;
    private boolean leaving;

    /*
     * Toleo 1.5: kutoka kwenye screen saver mara moja. Mguso wowote, kitufe chochote au kipanya
     * kinafunga saver papo hapo kwa wakeUp(), kabla tukio halijafika kwenye WebView.
     * Zamani WebView ilibaki ikichora wakati wa kufunga na skrini ikakaa nyeusi kwa muda.
     */
    private boolean leave() {
        if (System.currentTimeMillis() - startedAt < 400) return true; // mguso uliowasha saver wenyewe
        if (leaving) return true;
        leaving = true;
        if (web != null) web.onPause();
        wakeUp(); // inafunga saver na kurudisha skrini ya kawaida
        return true;
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) { return leave(); }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) { return leave(); }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (event.getActionMasked() == MotionEvent.ACTION_HOVER_MOVE) return true; // kipanya kinachoelea kidogo
        return leave();
    }

    @Override
    public boolean dispatchTrackballEvent(MotionEvent event) { return leave(); }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setInteractive(false);   // kugusa skrini kunafunga screen saver
        startedAt = System.currentTimeMillis();
        leaving = false;
        setFullscreen(true);
        setScreenBright(true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .setDomain("localhost")
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0c3c46"));
        web.setFocusable(false);
        web.setFocusableInTouchMode(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }
        });
        setContentView(web);
        web.loadUrl("https://localhost/public/index.html?dream=1");
    }

    @Override
    public void onDreamingStopped() {
        if (web != null) web.onPause();
        super.onDreamingStopped();
    }

    @Override
    public void onDetachedFromWindow() {
        if (web != null) {
            final WebView w = web;
            web = null;
            w.stopLoading();
            w.setWebViewClient(new WebViewClient());
            new Handler(Looper.getMainLooper()).post(w::destroy);
        }
        super.onDetachedFromWindow();
    }
}
