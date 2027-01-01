package com.inuutyzdev.jbcanvas

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import java.io.ByteArrayOutputStream
import java.io.File

private const val CHANNEL = "unduhan"
private const val NOTIF_ID = 1

/** Fungsi yang dipanggil index.html lewat window.EGAndroid */
class AndroidBridge(private val activity: PaintActivity) {

    private val buffer = ByteArrayOutputStream()
    private val notifications =
        activity.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    @Volatile private var background = false
    @Volatile private var downloading = false
    @Volatile private var progress = 0

    init {
        notifications.createNotificationChannel(
            NotificationChannel(CHANNEL, "Unduhan", NotificationManager.IMPORTANCE_LOW)
        )
    }

    fun setBackground(value: Boolean) {
        background = value
        if (value && downloading) showProgress() else notifications.cancel(NOTIF_ID)
    }

    @JavascriptInterface
    @Synchronized
    fun dlStart() {
        buffer.reset()
        progress = 0
        downloading = true
        activity.runOnUiThread { activity.requestNotificationPermission() }
    }

    @JavascriptInterface
    fun dlProgress(value: Int) {
        val changed = value / 5 != progress / 5
        progress = value
        if (background && changed) showProgress()
    }

    @JavascriptInterface
    @Synchronized
    fun dlChunk(base64: String) {
        buffer.write(Base64.decode(base64, Base64.DEFAULT))
    }

    /** Mengembalikan nama file jika berhasil, string kosong jika gagal */
    @JavascriptInterface
    @Synchronized
    fun dlFinish(mime: String, name: String): String {
        val result = try {
            save(buffer.toByteArray(), mime, name)
            name
        } catch (e: Exception) {
            ""
        }
        buffer.reset()
        downloading = false
        if (background) {
            notify(if (result.isEmpty()) "Gagal menyimpan" else "Tersimpan di folder Download", null)
        }
        return result
    }

    @JavascriptInterface
    @Synchronized
    fun dlAbort() {
        buffer.reset()
        downloading = false
        notifications.cancel(NOTIF_ID)
    }

    private fun save(bytes: ByteArray, mime: String, name: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = activity.contentResolver
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, name)
                put(MediaStore.Downloads.MIME_TYPE, mime)
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: error("Gagal membuat file")
            try {
                resolver.openOutputStream(uri)?.use { it.write(bytes) } ?: error("Gagal menulis")
                values.clear()
                values.put(MediaStore.Downloads.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
            } catch (e: Exception) {
                resolver.delete(uri, null, null)
                throw e
            }
        } else {
            @Suppress("DEPRECATION")
            val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            dir.mkdirs()
            val file = File(dir, name)
            file.writeBytes(bytes)
            MediaScannerConnection.scanFile(activity, arrayOf(file.path), arrayOf(mime), null)
        }
    }

    private fun showProgress() = notify("Mengunduh gambar $progress%", progress)

    private fun notify(text: String, value: Int?) {
        val builder = Notification.Builder(activity, CHANNEL)
            .setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle("InuuTyzDev Studio")
            .setContentText(text)
            .setOnlyAlertOnce(true)
        if (value != null) builder.setProgress(100, value, false)
        try {
            notifications.notify(NOTIF_ID, builder.build())
        } catch (_: SecurityException) {
        }
    }
}
