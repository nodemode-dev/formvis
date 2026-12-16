package ai.nodemode.formvis

import android.app.Application

class FormvisApp : Application() {
    val engine: Engine by lazy { Engine(this) }
}
