package ai.nodemode.formvis

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.chaquo.python.Python
import com.chaquo.python.android.AndroidPlatform
import java.util.concurrent.Executors

class Engine(private val context: Context) {
    data class Address(val origin: String, val key: String)

    private val worker = Executors.newSingleThreadExecutor { task -> Thread(task, "formvis-python").apply { isDaemon = true } }
    private val main = Handler(Looper.getMainLooper())
    private val waiting = mutableListOf<(Result<Address>) -> Unit>()
    private var outcome: Result<Address>? = null
    private var starting = false

    fun whenReady(done: (Result<Address>) -> Unit) {
        outcome?.let { done(it); return }
        waiting.add(done)
        if (starting) return
        starting = true
        worker.execute {
            val result = runCatching {
                if (!Python.isStarted()) Python.start(AndroidPlatform(context))
                val said = Python.getInstance().getModule("formvis_android")
                    .callAttr("start", context.filesDir.absolutePath, "", "", context.applicationInfo.nativeLibraryDir, SecretKey.dataKey(context)).toString()
                val parts = said.split("\n", limit = 2)
                require(parts.size == 2 && parts[0].startsWith("http://127.0.0.1:")) { "the engine gave no address" }
                Address(parts[0], parts[1]).also { EngineProvider.publish(it.origin, it.key, "/mcp") }
            }
            if (result.isFailure) EngineProvider.clear() else watch()
            main.post {
                outcome = result
                starting = false
                val calls = waiting.toList()
                waiting.clear()
                calls.forEach { it(result) }
            }
        }
    }

    /** Every few seconds: an engine that stopped serving (an unexpected exit) is taken out of the engine provider. */
    private fun watch() {
        main.postDelayed({
            worker.execute {
                val alive = runCatching { Python.getInstance().getModule("formvis_android").callAttr("alive").toBoolean() }.getOrDefault(false)
                if (alive) watch() else EngineProvider.clear()
            }
        }, WATCH_MS)
    }

    private companion object {
        const val WATCH_MS = 5000L
    }
}
