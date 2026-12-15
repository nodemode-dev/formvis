package ai.nodemode.formvis

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

object Files {
    private const val NAME_MAX = 120
    private val unsafe = Regex("[^A-Za-z0-9 ._()-]")

    fun home(context: Context): File = File(context.filesDir, "Formvis").canonicalFile

    fun inside(context: Context, path: String): File? {
        val file = runCatching { File(path).canonicalFile }.getOrNull() ?: return null
        val root = home(context)
        return file.takeIf { it.isFile && it.path.startsWith(root.path + File.separator) }
    }

    fun displayName(context: Context, uri: Uri): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0) else null
        }
    }.getOrNull() ?: uri.lastPathSegment?.substringAfterLast('/')

    fun bringIn(context: Context, uri: Uri): File? = runCatching {
        val given = displayName(context, uri)?.let { unsafe.replace(it, "_").trim('.', ' ') }.orEmpty()
        val type = context.contentResolver.getType(uri)
        val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(type ?: "") ?: "png"
        val name = (given.ifEmpty { "Picture" }.take(NAME_MAX)).let { if (it.contains('.')) it else "$it.$ext" }
        val inbox = File(home(context), "Inbox").apply { mkdirs() }
        var target = File(inbox, name)
        var n = 2
        while (target.exists()) target = File(inbox, "${name.substringBeforeLast('.')} ($n).${name.substringAfterLast('.')}").also { n++ }
        context.contentResolver.openInputStream(uri)?.use { input -> FileOutputStream(target).use { input.copyTo(it) } }
            ?: return null
        target
    }.getOrNull()

    fun copyOut(context: Context, file: File, uri: Uri): Boolean = runCatching {
        context.contentResolver.openOutputStream(uri, "wt")?.use { out -> FileInputStream(file).use { it.copyTo(out) } } != null
    }.getOrDefault(false)
}
