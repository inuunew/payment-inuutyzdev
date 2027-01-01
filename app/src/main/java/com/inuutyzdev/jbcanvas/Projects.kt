package com.inuutyzdev.jbcanvas

import android.app.Activity
import android.content.Intent
import android.util.Base64
import android.webkit.JavascriptInterface
import android.widget.Toast
import org.json.JSONArray
import java.io.File

/* Folder proyek npaint: setiap proyek = nama.png (+ nama.json bila disimpan dari editor). */
class Projects(private val activity: Activity) {
    private val dir get() = File(activity.filesDir, "npaint_projects").apply { mkdirs() }
    private val incoming get() = File(activity.cacheDir, "incoming.png")
    private fun file(name: String, ext: String) = File(dir, name.replace(Regex("[^A-Za-z0-9 _-]"), "_").take(60) + ext)

    @JavascriptInterface
    fun save(name: String, json: String, png: String): Boolean = try {
        file(name, ".png").writeBytes(Base64.decode(png, Base64.DEFAULT))
        if (json.isEmpty()) file(name, ".json").delete() else file(name, ".json").writeText(json)
        activity.runOnUiThread { Toast.makeText(activity, "Proyek tersimpan", Toast.LENGTH_SHORT).show() }
        true
    } catch (e: Exception) {
        false
    }

    @JavascriptInterface
    fun list(): String = JSONArray(
        dir.listFiles { f -> f.extension == "png" }.orEmpty().sortedByDescending { it.lastModified() }.map { it.nameWithoutExtension }
    ).toString()

    @JavascriptInterface
    fun json(name: String): String = file(name, ".json").let { if (it.exists()) it.readText() else "" }

    @JavascriptInterface
    fun png(name: String): String = file(name, ".png").let { if (it.exists()) Base64.encodeToString(it.readBytes(), Base64.NO_WRAP) else "" }

    @JavascriptInterface
    fun delete(name: String) {
        file(name, ".png").delete()
        file(name, ".json").delete()
    }

    @JavascriptInterface
    fun edit(png: String) {
        incoming.writeBytes(Base64.decode(png, Base64.DEFAULT))
        activity.runOnUiThread { (activity as PaintActivity).showNlab() }
    }

    @JavascriptInterface
    fun takeIncoming(): String {
        if (!incoming.exists()) return ""
        val data = Base64.encodeToString(incoming.readBytes(), Base64.NO_WRAP)
        incoming.delete()
        return data
    }
}
