package com.timeprotector.blocker

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.text.format.DateFormat
import android.view.accessibility.AccessibilityEvent
import android.view.inputmethod.InputMethodManager
import java.time.LocalDateTime
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference

class AppWatcherService : AccessibilityService() {

    private val activeRulesByPackage = AtomicReference<Map<String, BlockRule>>(emptyMap())
    private val currentSettings = AtomicReference(
        NativeSettings(strictModeEnabled = false, emergencyUnlockDailyLimit = 2, remainingEmergencyUnlocksToday = 2)
    )
    private val ioExecutor = Executors.newSingleThreadExecutor()

    private var blockOverlay: BlockOverlay? = null
    private var lastBlockedPackage: String? = null
    private var lastBlockedAtMs: Long = 0L
    private var ignoredPackages: Set<String> = emptySet()

    private val storeListener: () -> Unit = { reloadFromStore() }

    override fun onServiceConnected() {
        super.onServiceConnected()
        blockOverlay = BlockOverlay(this)
        ignoredPackages = resolveIgnoredPackages()
        reloadFromStore()
        RuleStore.addChangeListener(storeListener)
    }

    private fun reloadFromStore() {
        val enabled = RuleStore.getEnabledRules(this)
        activeRulesByPackage.set(enabled.associateBy { it.packageName })
        currentSettings.set(RuleStore.getSettings(this))
        if (enabled.isNotEmpty()) {
            WatcherForegroundService.start(this)
        }
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = event.packageName?.toString() ?: return
        if (pkg in ignoredPackages) return

        val rule = activeRulesByPackage.get()[pkg] ?: return
        val nowMs = System.currentTimeMillis()
        val nowDateTime = LocalDateTime.now()

        if (!TimeRules.isRuleBlockedAt(rule.toSchedule(), nowDateTime, nowMs)) return

        if (pkg == lastBlockedPackage && (nowMs - lastBlockedAtMs) < TRIGGER_COOLDOWN_MS) {
            return
        }
        lastBlockedPackage = pkg
        lastBlockedAtMs = nowMs

        performGlobalAction(GLOBAL_ACTION_HOME)

        val settings = currentSettings.get()
        val use24Hour = DateFormat.is24HourFormat(this)
        val releaseTimeLabel = TimeRules.formatMinutes(rule.endMinutes, use24Hour)
        val allowEmergency = !settings.strictModeEnabled && settings.remainingEmergencyUnlocksToday > 0

        blockOverlay?.show(
            packageName = rule.packageName,
            appLabel = rule.appLabel,
            reason = rule.reason,
            releaseTimeLabel = releaseTimeLabel,
            allowEmergencyUnlock = allowEmergency
        )

        ioExecutor.execute {
            RuleStore.recordAttempt(
                this,
                BlockAttempt(
                    packageName = rule.packageName,
                    appLabel = rule.appLabel,
                    timestampMs = nowMs,
                    wasEmergencyUnlocked = false
                )
            )
            ReleaseScheduler.scheduleReleaseForRule(this, rule, nowDateTime)
        }
    }

    override fun onInterrupt() {
        blockOverlay?.dismissImmediate()
    }

    override fun onDestroy() {
        super.onDestroy()
        RuleStore.removeChangeListener(storeListener)
        blockOverlay?.dismissImmediate()
        ioExecutor.shutdown()
    }

    private fun resolveIgnoredPackages(): Set<String> {
        val ignored = mutableSetOf(
            packageName,
            "com.android.systemui",
            "com.android.settings"
        )
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val homeInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            packageManager.resolveActivity(homeIntent, PackageManager.ResolveInfoFlags.of(0))
        } else {
            @Suppress("DEPRECATION")
            packageManager.resolveActivity(homeIntent, 0)
        }
        homeInfo?.activityInfo?.packageName?.let { ignored.add(it) }

        val imm = getSystemService(INPUT_METHOD_SERVICE) as? InputMethodManager
        imm?.enabledInputMethodList?.forEach { ignored.add(it.packageName) }
        return ignored
    }

    companion object {
        private const val TRIGGER_COOLDOWN_MS = 1_200L
    }
}

