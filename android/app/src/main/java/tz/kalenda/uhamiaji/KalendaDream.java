package tz.kalenda.uhamiaji;

import android.annotation.SuppressLint;
import android.graphics.Color;
import android.net.Uri;
import android.service.dreams.DreamService;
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

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setInteractive(false);   // kugusa skrini kunafunga screen saver
        setFullscreen(true);
        setScreenBright(true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .setDomain("localhost")
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#2b4fd8"));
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
    public void onDetachedFromWindow() {
        if (web != null) { web.destroy(); web = null; }
        super.onDetachedFromWindow();
    }
}
