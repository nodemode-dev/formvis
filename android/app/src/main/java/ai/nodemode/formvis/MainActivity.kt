package ai.nodemode.formvis

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.hardware.input.InputManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.InputDevice
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {
    private lateinit var root: FrameLayout
    private var web: WebView? = null
    private var origin: String? = null
    private var shown = false
    private var loaded = false
    private val incoming = mutableListOf<String>()
    private val io = Executors.newSingleThreadExecutor()
    private var choosing: ValueCallback<Array<Uri>>? = null
    private var saving: Pair<String, File>? = null
    private var form = ""
    private var platform: ScriptHandler? = null
    private var asking: String? = null

    private val allow = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        asking?.let { done(it, if (granted) "ready" else "permission") }
        asking = null
    }

    private val devices = object : InputManager.InputDeviceListener {
        override fun onInputDeviceAdded(deviceId: Int) = reform()
        override fun onInputDeviceRemoved(deviceId: Int) = reform()
        override fun onInputDeviceChanged(deviceId: Int) = reform()
    }

    private val chooser = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val callback = choosing ?: return@registerForActivityResult
        choosing = null
        val data = result.data
        val clips = data?.clipData
        val picked = when {
            result.resultCode != RESULT_OK -> null
            clips != null -> Array(clips.itemCount) { clips.getItemAt(it).uri }
            data?.data != null -> arrayOf(data.data!!)
            else -> null
        }
        callback.onReceiveValue(picked)
    }

    private val saver = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val (token, file) = saving ?: return@registerForActivityResult
        saving = null
        val uri = result.data?.data
        if (result.resultCode != RESULT_OK || uri == null) {
            done(token, "")
            return@registerForActivityResult
        }
        io.execute {
            val ok = Files.copyOut(this, file, uri)
            if (ok) file.delete()
            val label = if (ok) Files.displayName(this, uri) ?: file.name else ""
            runOnUiThread { done(token, label) }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        root = FrameLayout(this).apply { setBackgroundColor(Color.rgb(17, 17, 17)) }
        setContentView(root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val view = web
                if (view != null && view.canGoBack()) view.goBack() else moveTaskToBack(true)
            }
        })
        take(intent)
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            say(getString(R.string.webview_old))
            return
        }
        (application as FormvisApp).engine.whenReady { result ->
            result.onSuccess { open(it) }.onFailure { say(getString(R.string.engine_failed, it.message ?: it.javaClass.simpleName)) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        take(intent)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        reform()
    }

    override fun onStart() {
        super.onStart()
        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(devices, null)
        reform()
    }

    override fun onStop() {
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(devices)
        super.onStop()
    }

    private fun pointer(): Boolean = InputDevice.getDeviceIds().any { id ->
        InputDevice.getDevice(id)?.let { !it.isVirtual && (it.supportsSource(InputDevice.SOURCE_MOUSE) || it.supportsSource(InputDevice.SOURCE_TOUCHPAD)) } == true
    }

    private fun formFactor(): String {
        val wide = resources.configuration.screenWidthDp
        return when {
            wide >= 1024 && pointer() -> "desktop"
            wide >= 600 -> "tablet"
            else -> "phone"
        }
    }

    private fun platformScript(): String = "window.__FORM_PLATFORM__ = Object.freeze({os: \"android\", form: \"$form\"});"

    private fun reform() {
        val now = formFactor()
        if (now == form) return
        form = now
        val view = web ?: return
        val here = origin ?: return
        platform?.remove()
        platform = WebViewCompat.addDocumentStartJavaScript(view, platformScript(), setOf(here))
        view.evaluateJavascript("${platformScript()}window.dispatchEvent(new CustomEvent('form-platform'));", null)
    }

    override fun onDestroy() {
        web?.let {
            root.removeView(it)
            it.destroy()
        }
        web = null
        super.onDestroy()
    }

    private fun say(text: String) {
        root.removeAllViews()
        root.addView(TextView(this).apply {
            setTextColor(Color.rgb(247, 247, 247))
            textSize = 16f
            setPadding(48, 48, 48, 48)
            this.text = text
        })
    }

    private fun take(intent: Intent?) {
        if (intent == null) return
        val uri: Uri = when (intent.action) {
            Intent.ACTION_VIEW -> intent.data
            Intent.ACTION_SEND -> if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                else @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM)
            else -> null
        } ?: return
        intent.action = Intent.ACTION_MAIN
        io.execute {
            val file = Files.bringIn(this, uri)
            runOnUiThread {
                when {
                    file == null -> Toast.makeText(this, R.string.open_failed, Toast.LENGTH_LONG).show()
                    loaded -> hand(listOf(file.path))
                    else -> incoming.add(file.path)
                }
            }
        }
    }

    private fun hand(paths: List<String>) {
        val list = JSONArray(paths).toString()
        web?.evaluateJavascript("(function f(n){if(window.__formvisOpen)window.__formvisOpen($list);else if(n<60)setTimeout(function(){f(n+1)},250)})(0)", null)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun open(address: Engine.Address) {
        origin = address.origin
        val view = WebView(this)
        web = view
        view.setBackgroundColor(Color.rgb(17, 17, 17))
        view.visibility = View.INVISIBLE
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            setSupportMultipleWindows(false)
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            textZoom = 100
            mediaPlaybackRequiresUserGesture = true
            userAgentString = "$userAgentString FormVis-Android/${BuildConfig.VERSION_NAME}"
        }
        WebViewCompat.addDocumentStartJavaScript(view, "window.__FORMVIS_WINDOW_KEY = ${JSONObject.quote(address.key)};", setOf(address.origin))
        form = formFactor()
        platform = WebViewCompat.addDocumentStartJavaScript(view, platformScript(), setOf(address.origin))
        view.addJavascriptInterface(Bridge(), "FormvisAndroid")
        view.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (ours(request.url)) return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url).addCategory(Intent.CATEGORY_BROWSABLE)) }
                return true
            }

            override fun onPageFinished(view: WebView, url: String?) {
                if (!ours(Uri.parse(url ?: ""))) return
                loaded = true
                if (!shown) {
                    shown = true
                    view.visibility = View.VISIBLE
                }
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                root.removeView(view)
                view.destroy()
                web = null
                loaded = false
                shown = false
                recreate()
                return true
            }
        }
        view.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                choosing?.onReceiveValue(null)
                choosing = callback
                val types = params.acceptTypes.flatMap { it.split(',') }.map { it.trim() }.filter { it.contains('/') }
                val pick = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).apply {
                    type = types.singleOrNull() ?: "*/*"
                    if (types.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                }
                return try {
                    chooser.launch(pick)
                    true
                } catch (_: ActivityNotFoundException) {
                    choosing = null
                    false
                }
            }
        }
        root.addView(view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        val start = Uri.parse(address.origin).buildUpon().path("/")
        incoming.forEach { start.appendQueryParameter("open", it) }
        incoming.clear()
        view.loadUrl(start.build().toString())
    }

    private fun ours(uri: Uri): Boolean {
        val here = origin?.let { Uri.parse(it) } ?: return false
        return uri.scheme == "http" && uri.host == here.host && uri.port == here.port
    }

    private fun done(token: String, label: String) {
        web?.evaluateJavascript("window.__formvisAndroidDone && window.__formvisAndroidDone(${JSONObject.quote(token)}, ${JSONObject.quote(label)})", null)
    }

    private fun onPage(token: String, path: String, action: (File) -> Unit) {
        runOnUiThread {
            val view = web
            val file = Files.inside(this, path)
            if (view == null || !ours(Uri.parse(view.url ?: "")) || file == null) {
                done(token, "")
                return@runOnUiThread
            }
            action(file)
        }
    }

    private fun termuxInstalled(): Boolean = runCatching { packageManager.getPackageInfo(TERMUX, 0); true }.getOrDefault(false)

    private fun termuxState(): String = when {
        !termuxInstalled() -> "missing"
        ContextCompat.checkSelfPermission(this, RUN_COMMAND) != PackageManager.PERMISSION_GRANTED -> "permission"
        else -> "ready"
    }

    inner class Bridge {
        @JavascriptInterface
        fun save(token: String, path: String, name: String, mime: String) = onPage(token, path) { file ->
            saving?.let { done(it.first, "") }
            saving = token to file
            val ask = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(mime.ifBlank { "application/octet-stream" })
                .putExtra(Intent.EXTRA_TITLE, name)
            try {
                saver.launch(ask)
            } catch (_: ActivityNotFoundException) {
                saving = null
                done(token, "")
            }
        }

        @JavascriptInterface
        fun share(token: String, path: String, name: String, mime: String) = onPage(token, path) { file ->
            val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", file)
            val send = Intent(Intent.ACTION_SEND).setType(mime.ifBlank { "application/octet-stream" })
                .putExtra(Intent.EXTRA_STREAM, uri)
                .putExtra(Intent.EXTRA_TITLE, name)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            runCatching { startActivity(Intent.createChooser(send, getString(R.string.share_title))) }
            done(token, name)
        }

        /** The agent dock's Termux state (contract C3): missing, permission (the app lacks Run commands in Termux), or ready. */
        @JavascriptInterface
        fun termux(): String = termuxState()

        /** Asks for Termux's Run commands permission; answers with the state after the person chose. */
        @JavascriptInterface
        fun allowTermux(token: String) = runOnUiThread {
            if (termuxState() != "permission") {
                done(token, termuxState())
                return@runOnUiThread
            }
            asking = token
            allow.launch(RUN_COMMAND)
        }

        /** Starts `command` in a Termux session through its RUN_COMMAND service; Termux must also have
         *  allow-external-apps=true in ~/.termux/termux.properties, which only Termux can check. */
        @JavascriptInterface
        fun runInTermux(token: String, command: String) = runOnUiThread {
            if (termuxState() != "ready") {
                done(token, termuxState())
                return@runOnUiThread
            }
            val run = Intent().setClassName(TERMUX, "$TERMUX.app.RunCommandService")
                .setAction("$TERMUX.RUN_COMMAND")
                .putExtra("$TERMUX.RUN_COMMAND_PATH", "/data/data/$TERMUX/files/usr/bin/bash")
                .putExtra("$TERMUX.RUN_COMMAND_ARGUMENTS", arrayOf("-lc", command))
                .putExtra("$TERMUX.RUN_COMMAND_WORKDIR", "/data/data/$TERMUX/files/home")
                .putExtra("$TERMUX.RUN_COMMAND_BACKGROUND", false)
            val ok = runCatching { startService(run) }.isSuccess
            done(token, if (ok) "started" else "refused")
        }
    }

    companion object {
        private const val TERMUX = "com.termux"
        private const val RUN_COMMAND = "com.termux.permission.RUN_COMMAND"
    }
}
