package cl.holya.yo_gano;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.View;
import java.io.ByteArrayInputStream;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String INDEX = "https://" + HOST + "/index.html";
    private WebView view;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xfff4f8f4);
        getWindow().setNavigationBarColor(0xfff4f8f4);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        view = new WebView(this);
        view.setBackgroundColor(0xfff4f8f4);
        setContentView(view);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setDomStorageEnabled(true);
        view.getSettings().setAllowFileAccess(false);
        view.getSettings().setAllowContentAccess(false);
        view.getSettings().setBlockNetworkLoads(true);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView ignored, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView ignored, WebResourceRequest request) {
                if ("https".equals(request.getUrl().getScheme()) && HOST.equals(request.getUrl().getHost())
                        && "GET".equals(request.getMethod())) {
                    String path = request.getUrl().getPath();
                    String mime = null;
                    if ("/index.html".equals(path)) mime = "text/html";
                    if ("/style.css".equals(path)) mime = "text/css";
                    if ("/calc.js".equals(path) || "/app.js".equals(path)) mime = "text/javascript";
                    if (mime != null) {
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(path.substring(1)));
                        } catch (IOException ignoredException) { }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }
        });
        view.loadUrl(INDEX);
    }
}
