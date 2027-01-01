package com.inuutyzdev.jbcanvas

import android.annotation.SuppressLint
import android.content.ContentValues
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.widget.FrameLayout
import android.provider.MediaStore
import android.util.Base64
import android.webkit.*
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import java.io.File

class PaintActivity : AppCompatActivity() {
    private var page: WebView? = null
    private var jb: WebView? = null
    private lateinit var root: FrameLayout
    private var bridge: AndroidBridge? = null
    private val askPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) askPermission.launch(android.Manifest.permission.POST_NOTIFICATIONS)
    }

    override fun onStart() { super.onStart(); bridge?.setBackground(false) }
    override fun onStop() { bridge?.setBackground(true); super.onStop() }

    fun showNlab() {
        jb?.visibility = View.GONE
        page?.evaluateJavascript("window.npIncoming && npIncoming()", null)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun showJb() {
        jb?.let { it.visibility = View.VISIBLE; it.evaluateJavascript("window.egJbOpen && egJbOpen()", null); return }
        val view = WebView(this)
        view.settings.javaScriptEnabled = true
        view.settings.domStorageEnabled = true
        view.settings.textZoom = 100
        val loader = WebViewAssetLoader.Builder().addPathHandler("/") { path -> openAsset(path) }.build()
        view.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, request: WebResourceRequest) =
                loader.shouldInterceptRequest(request.url)
            override fun shouldOverrideUrlLoading(v: WebView, request: WebResourceRequest) =
                request.url.host != "appassets.androidplatform.net"
        }
        view.webChromeClient = chrome
        bridge = AndroidBridge(this)
        view.addJavascriptInterface(bridge!!, "EGAndroid")
        view.addJavascriptInterface(Projects(this), "NP")
        view.addJavascriptInterface(this, "AndroidSave")
        root.addView(view)
        jb = view
        view.loadUrl("https://appassets.androidplatform.net/index.html")
    }

    private fun openAsset(path: String): WebResourceResponse? {
        val mime = when (path.substringAfterLast('.').lowercase()) {
            "html" -> "text/html"
            "css" -> "text/css"
            "js" -> "application/javascript"
            "json" -> "application/json"
            "svg" -> "image/svg+xml"
            "webp" -> "image/webp"
            "jpg", "jpeg" -> "image/jpeg"
            "png" -> "image/png"
            "woff2" -> "font/woff2"
            else -> "text/plain"
        }
        return try { WebResourceResponse(mime, null, assets.open("www/$path")) } catch (e: java.io.IOException) { null }
    }

    private val chrome = object : WebChromeClient() {
        override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
            chooser?.onReceiveValue(null)
            chooser = callback
            pick.launch("*/*")
            return true
        }
    }

    @JavascriptInterface
    fun closeJb() = runOnUiThread { showNlab() }

    override fun onResume() {
        super.onResume()
        page?.evaluateJavascript("window.npIncoming && npIncoming()", null)
    }

    private var chooser: ValueCallback<Array<Uri>>? = null
    private val pick = registerForActivityResult(ActivityResultContracts.GetMultipleContents()) {
        chooser?.onReceiveValue(it.toTypedArray())
        chooser = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val web = WebView(this)
        web.fitsSystemWindows = true
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                loader.shouldInterceptRequest(request.url)
        }
        web.webChromeClient = chrome
        web.addJavascriptInterface(this, "AndroidSave")
        web.addJavascriptInterface(Projects(this), "NP")
        page = web
        root = FrameLayout(this).apply { fitsSystemWindows = true; addView(web) }
        web.fitsSystemWindows = false
        setContentView(root)
        web.loadUrl("https://appassets.androidplatform.net/assets/minipaint/index.html")
    }

    @JavascriptInterface
    fun openJb() = runOnUiThread { showJb() }

    @JavascriptInterface
    fun save(name: String, mime: String, data: String) {
        val message = try {
            val bytes = Base64.decode(data, Base64.DEFAULT)
            val safe = File(name).name
            if (Build.VERSION.SDK_INT >= 29) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safe)
                    put(MediaStore.Downloads.MIME_TYPE, mime)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)!!
                contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
                "Tersimpan di Download"
            } else {
                File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), safe).writeBytes(bytes)
                "Tersimpan di folder aplikasi"
            }
        } catch (e: Exception) {
            "Gagal menyimpan"
        }
        runOnUiThread { Toast.makeText(this, message, Toast.LENGTH_LONG).show() }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        jb?.let { if (it.visibility == View.VISIBLE) { if (it.canGoBack()) it.goBack() else showNlab(); return } }
        AlertDialog.Builder(this).setMessage("Keluar dari editor foto? Perubahan yang belum disimpan bisa hilang.")
            .setPositiveButton("Keluar") { _, _ -> finish() }
            .setNegativeButton("Batal", null).show()
    }
}
