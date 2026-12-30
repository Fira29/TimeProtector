package com.timeprotector.blocker

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import com.timeprotector.MainActivity
import com.timeprotector.R

class BlockOverlay(private val context: Context) {

    private val windowManager =
        context.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
    private val mainHandler = Handler(Looper.getMainLooper())
    private var currentView: View? = null
    private var dismissRunnable: Runnable? = null

    fun show(
        packageName: String,
        appLabel: String,
        reason: String,
        releaseTimeLabel: String,
        allowEmergencyUnlock: Boolean,
        durationSeconds: Int = 5
    ) {
        if (!Settings.canDrawOverlays(context)) return
        val wm = windowManager ?: return

        mainHandler.post {
            dismissImmediate()

            val container = FrameLayout(context).apply {
                setBackgroundColor(Color.argb(175, 10, 18, 16))
                val pad = dp(24)
                setPadding(pad, pad, pad, pad)
            }

            val cardBg = GradientDrawable().apply {
                setColor(Color.parseColor("#142622"))
                cornerRadius = dp(24).toFloat()
                setStroke(dp(1), Color.parseColor("#2E6B5B"))
            }

            val card = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                background = cardBg
                val pad = dp(24)
                setPadding(pad, pad, pad, pad)
                elevation = dp(12).toFloat()
            }

            val badgeView = TextView(context).apply {
                text = context.getString(R.string.app_name)
                setTextColor(Color.parseColor("#6EF2C7"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
                typeface = Typeface.DEFAULT_BOLD
            }

            val headlineView = TextView(context).apply {
                text = context.getString(R.string.overlay_blocked_until, appLabel, releaseTimeLabel)
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 21f)
                typeface = Typeface.DEFAULT_BOLD
                setPadding(0, dp(10), 0, dp(12))
            }

            val cleanReason = reason.trim().ifEmpty {
                context.getString(R.string.overlay_default_reason)
            }
            val reasonView = TextView(context).apply {
                text = context.getString(R.string.overlay_you_said, cleanReason)
                setTextColor(Color.parseColor("#D5E7E1"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
                setPadding(0, 0, 0, dp(20))
            }

            val okButton = Button(context).apply {
                text = context.getString(R.string.overlay_ok)
                isAllCaps = false
                setTextColor(Color.parseColor("#0A1F1A"))
                background = GradientDrawable().apply {
                    setColor(Color.parseColor("#6EF2C7"))
                    cornerRadius = dp(14).toFloat()
                }
                setOnClickListener { dismissImmediate() }
            }

            card.addView(badgeView)
            card.addView(headlineView)
            card.addView(reasonView)
            card.addView(
                okButton,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
            )

            if (allowEmergencyUnlock) {
                val emergencyBtn = Button(context).apply {
                    text = context.getString(R.string.overlay_emergency_unlock)
                    isAllCaps = false
                    setTextColor(Color.parseColor("#9CC2B6"))
                    setBackgroundColor(Color.TRANSPARENT)
                    setOnClickListener {
                        dismissImmediate()
                        RuleStore.setPendingEmergencyPackage(context, packageName)
                        val intent = Intent(context, MainActivity::class.java).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                            putExtra(EXTRA_EMERGENCY_PACKAGE, packageName)
                        }
                        context.startActivity(intent)
                    }
                }
                card.addView(
                    emergencyBtn,
                    LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        LinearLayout.LayoutParams.WRAP_CONTENT
                    ).apply { topMargin = dp(8) }
                )
            }

            container.addView(
                card,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER
                )
            )
            container.setOnClickListener { dismissImmediate() }

            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            ).apply {
                gravity = Gravity.CENTER
            }

            try {
                wm.addView(container, params)
                currentView = container
                val durationMs = durationSeconds.coerceIn(2, 15) * 1000L
                val runnable = Runnable { fadeOutAndRemove(container) }
                dismissRunnable = runnable
                mainHandler.postDelayed(runnable, durationMs)
            } catch (_: Exception) {
                currentView = null
            }
        }
    }

    private fun fadeOutAndRemove(view: View) {
        if (currentView !== view) return
        view.animate()
            .alpha(0f)
            .setDuration(250L)
            .withEndAction { dismissImmediate() }
            .start()
    }

    fun dismissImmediate() {
        dismissRunnable?.let { mainHandler.removeCallbacks(it) }
        dismissRunnable = null
        val view = currentView ?: return
        currentView = null
        try {
            windowManager?.removeViewImmediate(view)
        } catch (_: Exception) {
        }
    }

    private fun dp(value: Int): Int = TypedValue.applyDimension(
        TypedValue.COMPLEX_UNIT_DIP,
        value.toFloat(),
        context.resources.displayMetrics
    ).toInt()

    companion object {
        const val EXTRA_EMERGENCY_PACKAGE = "extra_emergency_package"
    }
}

