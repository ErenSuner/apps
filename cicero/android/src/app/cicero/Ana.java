package app.cicero;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Yayındaki sayfayı kendi penceresinde açar. Kartlar ve sürüm sayfadan geldiği için bu paketin güncellenmesi gerekmez. */
public class Ana extends Activity {
  private static final String SAYFA = "https://erensuner.github.io/apps/cicero/";
  private WebView web;

  @Override
  protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.setWebViewClient(new WebViewClient() {
      @Override
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (r.getUrl().toString().startsWith(SAYFA)) return false;
        startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
        return true;
      }
    });
    setContentView(web);
    if (b == null) web.loadUrl(SAYFA);
    else web.restoreState(b);
  }

  @Override
  protected void onSaveInstanceState(Bundle b) {
    super.onSaveInstanceState(b);
    web.saveState(b);
  }

  @Override
  public void onBackPressed() {
    if (web.canGoBack()) web.goBack();
    else super.onBackPressed();
  }
}
