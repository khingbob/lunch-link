package com.lunchlink.voice

import android.app.Activity
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.speech.RecognizerIntent
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LunchVoiceModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private var pending: Promise? = null
  private var owner: Activity? = null
  private var requestCode = 0x4C00
  private val timeout = Runnable { finish(error = "Speech input timed out") }

  override fun definition() = ModuleDefinition {
    Name("LunchVoice")

    Function("isAvailable") {
      val manager = appContext.currentActivity?.packageManager
      manager != null && Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).resolveActivity(manager) != null
    }

    AsyncFunction("listen") { language: String, promise: Promise ->
      finish()
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.reject("ERR_VOICE", "No active screen", null)
        return@AsyncFunction
      }

      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
        putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
      }
      // Ignore late activity results from a cancelled request.
      requestCode = 0x4C00 + ((requestCode + 1) and 0xFF)
      owner = activity
      pending = promise
      try {
        activity.startActivityForResult(intent, requestCode)
        main.postDelayed(timeout, 30_000)
      } catch (e: RuntimeException) {
        owner = null
        finish(error = "Speech input unavailable")
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("cancel") { finish() }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, result ->
      if (result.requestCode == requestCode && pending != null) {
        owner = null
        val text = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        when {
          result.resultCode == Activity.RESULT_CANCELED -> finish()
          result.resultCode == Activity.RESULT_OK && !text.isNullOrBlank() -> finish(text)
          else -> finish(error = "Speech not recognized")
        }
      }
    }

    OnActivityDestroys { finish() }
    OnDestroy { main.post { finish() } }
  }

  private fun finish(text: String = "", error: String? = null) {
    val promise = pending ?: return
    pending = null
    main.removeCallbacks(timeout)
    owner?.finishActivity(requestCode)
    owner = null
    if (error == null) promise.resolve(text) else promise.reject("ERR_VOICE", error, null)
  }
}
