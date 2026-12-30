package io.github.vtlo.mtbots;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayDeque;
import java.util.HashMap;

/** Runs one MTbot (assets/index.html) in a WebView, served from a private https origin. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int REQ_FILE = 1, REQ_SAVE = 2, REQ_MIC = 3;

    private static final class Save {
        String name, mime;
        File file;
        OutputStream out;
    }

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private PermissionRequest micRequest;
    private final HashMap<Integer, Save> writing = new HashMap<Integer, Save>();
    private final ArrayDeque<Save> ready = new ArrayDeque<Save>();
    private Save saving;
    private int nextId;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Saver(), "VTLOSave");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                try {
                    return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                } catch (IOException e) {
                    return null;
                }
            }

            // no @Override: added in API 24 (our minSdk), newer than the android-23 jar we compile against
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!r.isForMainFrame() || HOST.equals(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception e) {
                    toast("No app can open this link");
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    startActivityForResult(i, REQ_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest r) {
                boolean audio = false;
                for (String res : r.getResources())
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) audio = true;
                if (!audio || !HOST.equals(r.getOrigin().getHost())) {
                    r.deny();
                } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    micRequest = r;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                }
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Receives a file from shim.js in base64 chunks. */
    private final class Saver {
        @JavascriptInterface
        public synchronized int begin(String name, String mime) {
            int id = ++nextId;
            try {
                Save s = new Save();
                s.name = name;
                s.mime = mime == null || mime.length() == 0 ? "application/octet-stream" : mime;
                s.file = File.createTempFile("save", null, getCacheDir());
                s.out = new FileOutputStream(s.file);
                writing.put(id, s);
            } catch (IOException e) {
                toast("Save failed: " + e.getMessage());
            }
            return id;
        }

        @JavascriptInterface
        public synchronized void chunk(int id, String data) {
            Save s = writing.get(id);
            if (s == null) return;
            try {
                s.out.write(Base64.decode(data, Base64.DEFAULT));
            } catch (IOException e) {
                writing.remove(id);
                toast("Save failed: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public synchronized void end(int id) {
            final Save s = writing.remove(id);
            if (s == null) return;
            try {
                s.out.close();
            } catch (IOException e) {
                toast("Save failed: " + e.getMessage());
                return;
            }
            runOnUiThread(new Runnable() {
                public void run() {
                    ready.add(s);
                    askWhere();
                }
            });
        }
    }

    private void askWhere() {
        if (saving != null || ready.isEmpty()) return;
        saving = ready.poll();
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(saving.mime.split(";")[0]);
        i.putExtra(Intent.EXTRA_TITLE, saving.name);
        try {
            startActivityForResult(i, REQ_SAVE);
        } catch (Exception e) {
            saving = null;
            toast("No file picker on this device");
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FILE && fileCallback != null) {
            Uri[] uris = null;
            if (res == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null) {
                    uris = new Uri[clip.getItemCount()];
                    for (int k = 0; k < uris.length; k++) uris[k] = clip.getItemAt(k).getUri();
                } else if (data.getData() != null) {
                    uris = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(uris);
            fileCallback = null;
        } else if (req == REQ_SAVE && saving != null) {
            if (res == RESULT_OK && data != null && data.getData() != null) copy(saving.file, data.getData());
            saving.file.delete();
            saving = null;
            askWhere();
        }
    }

    private void copy(File from, Uri to) {
        try {
            InputStream in = new FileInputStream(from);
            OutputStream out = getContentResolver().openOutputStream(to);
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            out.close();
            in.close();
            toast("Saved");
        } catch (Exception e) {
            toast("Save failed: " + e.getMessage());
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] grants) {
        if (req != REQ_MIC || micRequest == null) return;
        if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED)
            micRequest.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else micRequest.deny();
        micRequest = null;
    }

    private void toast(final String text) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(MainActivity.this, text, Toast.LENGTH_LONG).show();
            }
        });
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
