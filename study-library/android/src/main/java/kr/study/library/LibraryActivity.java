package kr.study.library;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class LibraryActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final int IMPORT = 1, EXPORT = 2;
    private WebView reader;
    private FrameLayout page;
    private ValueCallback<Uri[]> importFile;
    private String pendingBackup;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        reader = new WebView(this);
        page = new FrameLayout(this);
        page.addView(reader);
        setContentView(page);
        Appearance appearance = new Appearance();
        applyTone(appearance.systemDark());
        reader.addJavascriptInterface(appearance, "LibraryAppearance");
        reader.addJavascriptInterface(new QuestionClipboard(), "LibraryClipboard");
        page.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        reader.getSettings().setJavaScriptEnabled(true);
        reader.getSettings().setDomStorageEnabled(true);
        reader.getSettings().setAllowFileAccess(false);
        reader.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (local(uri) && path != null && path.startsWith("/assets/") && !path.contains("..")) {
                    String extension = MimeTypeMap.getFileExtensionFromUrl(path);
                    String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
                    if ("js".equals(extension)) mime = "text/javascript";
                    try {
                        return new WebResourceResponse(mime, null, getAssets().open(path.substring(8)));
                    } catch (IOException missing) { /* Fall through to the local 404. */ }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !local(uri);
            }
        });
        reader.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (importFile != null) importFile.onReceiveValue(null);
                importFile = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                startActivityForResult(pick, IMPORT);
                return true;
            }
        });
        reader.addJavascriptInterface(new BackupWriter(), "LibraryBackup");
        if (state == null || reader.restoreState(state) == null)
            reader.loadUrl(ORIGIN + "/assets/index.html");
    }

    private boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getAuthority());
    }

    private void applyTone(boolean dark) {
        int color = dark ? 0xff151d1b : 0xfff8f7f2;
        page.setBackgroundColor(color);
        reader.setBackgroundColor(color);
        android.view.View decor = getWindow().getDecorView();
        int mask = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (android.os.Build.VERSION.SDK_INT >= 26) mask |= android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        int flags = decor.getSystemUiVisibility();
        decor.setSystemUiVisibility(dark ? flags & ~mask : flags | mask);
        getWindow().setStatusBarColor(color);
        if (android.os.Build.VERSION.SDK_INT >= 26) getWindow().setNavigationBarColor(color);
    }

    public final class Appearance {
        @JavascriptInterface public boolean systemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public void setDark(boolean dark) { runOnUiThread(() -> applyTone(dark)); }
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        reader.evaluateJavascript("window.LearningTheme?.refresh()", null);
    }

    public final class QuestionClipboard {
        @JavascriptInterface public boolean copy(String text, String html) {
            ClipboardManager clipboard = getSystemService(ClipboardManager.class);
            // Keep large scans below Android's transaction limit. Text is always available.
            try {
                if (!html.isEmpty() && html.length() + text.length() < 350000) {
                    clipboard.setPrimaryClip(ClipData.newHtmlText("러닝베이스 문제", text, html));
                    return true;
                }
            } catch (RuntimeException ignored) { /* Retry as plain text. */ }
            try {
                clipboard.setPrimaryClip(ClipData.newPlainText("러닝베이스 문제", text));
                return true;
            } catch (RuntimeException error) {
                return false;
            }
        }
    }

    public final class BackupWriter {
        @JavascriptInterface public void save(String filename, String json) {
            runOnUiThread(() -> {
                if (pendingBackup != null) return;
                pendingBackup = json;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, filename);
                startActivityForResult(save, EXPORT);
            });
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == IMPORT && importFile != null) {
            importFile.onReceiveValue(uri == null ? null : new Uri[]{uri});
            importFile = null;
        } else if (request == EXPORT) {
            if (uri != null && pendingBackup != null) {
                try (OutputStream file = getContentResolver().openOutputStream(uri, "wt")) {
                    file.write(pendingBackup.getBytes(StandardCharsets.UTF_8));
                } catch (Exception error) {
                    Toast.makeText(this, "백업 파일을 저장하지 못했습니다.", Toast.LENGTH_LONG).show();
                }
            }
            pendingBackup = null;
        }
    }
    @Override protected void onSaveInstanceState(Bundle state) { super.onSaveInstanceState(state); reader.saveState(state); }
    @Override public void onBackPressed() { if (reader.canGoBack()) reader.goBack(); else super.onBackPressed(); }
}
