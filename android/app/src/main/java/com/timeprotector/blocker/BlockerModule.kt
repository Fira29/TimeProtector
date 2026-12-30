package com.timeprotector.blocker

import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.os.Build
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors

class BlockerModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private val ioExecutor = Executors.newSingleThreadExecutor()

    override fun getName(): String = "NativeBlocker"

    @ReactMethod
    fun getRules(promise: Promise) {
        ioExecutor.execute {
            try {
                val rules = RuleStore.getRules(reactContext)
                val array = Arguments.createArray()
                rules.forEach { array.pushMap(ruleToWritableMap(it)) }
                promise.resolve(array)
            } catch (e: Exception) {
                promise.reject("GET_RULES_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun saveRule(ruleMap: ReadableMap, promise: Promise) {
        ioExecutor.execute {
            try {
                val packageName = ruleMap.getString("packageName")
                    ?: return@execute promise.reject("INVALID_ARG", "packageName is required")
                val appLabel = ruleMap.getString("appLabel") ?: packageName
                val startMinutes = ruleMap.getInt("startMinutes")
                val endMinutes = ruleMap.getInt("endMinutes")
                val daysBitmask = if (ruleMap.hasKey("daysBitmask")) ruleMap.getInt("daysBitmask") else DayMask.ALL_DAYS
                val reason = if (ruleMap.hasKey("reason")) ruleMap.getString("reason") ?: "" else ""
                val isEnabled = if (ruleMap.hasKey("isEnabled")) ruleMap.getBoolean("isEnabled") else true

                val rule = BlockRule(
                    packageName = packageName,
                    appLabel = appLabel,
                    startMinutes = startMinutes,
                    endMinutes = endMinutes,
                    daysBitmask = daysBitmask,
                    reason = reason.trim(),
                    isEnabled = isEnabled,
                    updatedAtMs = System.currentTimeMillis()
                )
                val saved = RuleStore.upsertRule(reactContext, rule)
                if (!saved) {
                    return@execute promise.reject("STRICT_LOCKED", "Strict mode is active while this rule is blocking.")
                }
                if (rule.isEnabled) {
                    ReleaseScheduler.scheduleReleaseForRule(reactContext, rule)
                    WatcherForegroundService.start(reactContext)
                } else {
                    ReleaseScheduler.cancelReleaseAlarm(reactContext, rule.packageName)
                }
                val updated = RuleStore.getRule(reactContext, packageName) ?: rule
                promise.resolve(ruleToWritableMap(updated))
            } catch (e: Exception) {
                promise.reject("SAVE_RULE_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun setRuleEnabled(packageName: String, enabled: Boolean, promise: Promise) {
        ioExecutor.execute {
            try {
                val ok = RuleStore.setRuleEnabled(reactContext, packageName, enabled)
                if (!ok) {
                    return@execute promise.reject("STRICT_LOCKED", "Cannot disable while strict mode is blocking.")
                }
                val rule = RuleStore.getRule(reactContext, packageName)
                if (enabled && rule != null) {
                    ReleaseScheduler.scheduleReleaseForRule(reactContext, rule)
                    WatcherForegroundService.start(reactContext)
                } else {
                    ReleaseScheduler.cancelReleaseAlarm(reactContext, packageName)
                }
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("TOGGLE_RULE_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun deleteRule(packageName: String, promise: Promise) {
        ioExecutor.execute {
            try {
                val ok = RuleStore.deleteRule(reactContext, packageName)
                if (!ok) {
                    return@execute promise.reject("STRICT_LOCKED", "Cannot delete while strict mode is blocking.")
                }
                ReleaseScheduler.cancelReleaseAlarm(reactContext, packageName)
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("DELETE_RULE_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun getInstalledApps(promise: Promise) {
        ioExecutor.execute {
            try {
                val pm = reactContext.packageManager
                val mainIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                val homePkg = resolveHomePackage(pm)

                val resolveInfos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    pm.queryIntentActivities(mainIntent, PackageManager.ResolveInfoFlags.of(0))
                } else {
                    @Suppress("DEPRECATION")
                    pm.queryIntentActivities(mainIntent, 0)
                }

                val apps = resolveInfos
                    .asSequence()
                    .map { it.activityInfo.packageName }
                    .distinct()
                    .filter { pkg -> pkg != reactContext.packageName && pkg != homePkg }
                    .mapNotNull { pkg ->
                        try {
                            val appInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                pm.getApplicationInfo(pkg, PackageManager.ApplicationInfoFlags.of(0))
                            } else {
                                @Suppress("DEPRECATION")
                                pm.getApplicationInfo(pkg, 0)
                            }
                            val label = pm.getApplicationLabel(appInfo).toString()
                            val iconUri = runCatching {
                                drawableToBase64Uri(pm.getApplicationIcon(appInfo))
                            }.getOrNull()
                            Triple(pkg, label, iconUri)
                        } catch (_: PackageManager.NameNotFoundException) {
                            null
                        }
                    }
                    .sortedWith(
                        compareByDescending<Triple<String, String, String?>> { it.first in SUGGESTED_SOCIAL_PACKAGES }
                            .thenBy { it.second.lowercase() }
                    )
                    .toList()

                val array = Arguments.createArray()
                apps.forEach { (pkg, label, iconUri) ->
                    val map = Arguments.createMap().apply {
                        putString("packageName", pkg)
                        putString("appLabel", label)
                        putBoolean("isSuggestedSocial", pkg in SUGGESTED_SOCIAL_PACKAGES)
                        if (iconUri != null) putString("iconUri", iconUri) else putNull("iconUri")
                    }
                    array.pushMap(map)
                }
                promise.resolve(array)
            } catch (e: Exception) {
                promise.reject("INSTALLED_APPS_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun getPermissionStatus(promise: Promise) {
        try {
            val health = PermissionChecker.check(reactContext)
            val map = Arguments.createMap().apply {
                putBoolean("accessibilityEnabled", health.accessibilityEnabled)
                putBoolean("overlayEnabled", health.overlayEnabled)
                putBoolean("notificationsEnabled", health.notificationsEnabled)
                putBoolean("exactAlarmsEnabled", health.exactAlarmsEnabled)
                putBoolean("batteryOptimizationIgnored", health.batteryOptimizationIgnored)
                putBoolean("deviceAdminEnabled", health.deviceAdminEnabled)
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("PERMISSION_STATUS_ERROR", e)
        }
    }

    @ReactMethod
    fun openAccessibilitySettings(promise: Promise) {
        launchSettingsIntent(PermissionChecker.accessibilitySettingsIntent(), promise)
    }

    @ReactMethod
    fun openOverlaySettings(promise: Promise) {
        launchSettingsIntent(PermissionChecker.overlaySettingsIntent(reactContext), promise)
    }

    @ReactMethod
    fun openExactAlarmSettings(promise: Promise) {
        launchSettingsIntent(PermissionChecker.exactAlarmSettingsIntent(reactContext), promise)
    }

    @ReactMethod
    fun openBatteryOptimizationSettings(promise: Promise) {
        launchSettingsIntent(PermissionChecker.batteryOptimizationIntent(reactContext), promise)
    }

    @ReactMethod
    fun openAppDetailsSettings(promise: Promise) {
        launchSettingsIntent(PermissionChecker.appDetailsIntent(reactContext), promise)
    }

    @ReactMethod
    fun openDeviceAdminSettings(promise: Promise) {
        launchSettingsIntent(PermissionChecker.deviceAdminIntent(reactContext), promise)
    }

    @ReactMethod
    fun getSettings(promise: Promise) {
        try {
            val settings = RuleStore.getSettings(reactContext)
            val map = Arguments.createMap().apply {
                putBoolean("strictModeEnabled", settings.strictModeEnabled)
                putInt("emergencyUnlockDailyLimit", settings.emergencyUnlockDailyLimit)
                putInt("remainingEmergencyUnlocksToday", settings.remainingEmergencyUnlocksToday)
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("GET_SETTINGS_ERROR", e)
        }
    }

    @ReactMethod
    fun setStrictMode(enabled: Boolean, promise: Promise) {
        try {
            val ok = RuleStore.setStrictMode(reactContext, enabled)
            if (!ok) {
                promise.reject("STRICT_LOCKED", "Cannot disable Strict Mode while an app is actively blocked.")
            } else {
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("SET_STRICT_ERROR", e)
        }
    }

    @ReactMethod
    fun setEmergencyUnlockDailyLimit(limit: Int, promise: Promise) {
        try {
            val ok = RuleStore.setEmergencyUnlockDailyLimit(reactContext, limit)
            if (!ok) {
                promise.reject("STRICT_LOCKED", "Cannot change limit while Strict Mode is actively blocking.")
            } else {
                promise.resolve(true)
            }
        } catch (e: Exception) {
            promise.reject("SET_LIMIT_ERROR", e)
        }
    }

    @ReactMethod
    fun triggerEmergencyUnlock(packageName: String, promise: Promise) {
        ioExecutor.execute {
            try {
                val unlockUntilMs = RuleStore.triggerEmergencyUnlock(reactContext, packageName)
                if (unlockUntilMs == null) {
                    promise.resolve(false)
                    return@execute
                }
                val rule = RuleStore.getRule(reactContext, packageName)
                ReleaseScheduler.scheduleEmergencyRelock(
                    context = reactContext,
                    packageName = packageName,
                    appLabel = rule?.appLabel ?: packageName,
                    unlockUntilMs = unlockUntilMs
                )
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("EMERGENCY_UNLOCK_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun getStats(promise: Promise) {
        ioExecutor.execute {
            try {
                val stats = RuleStore.getStats(reactContext)
                val perAppArr = Arguments.createArray()
                stats.perApp.forEach { item ->
                    perAppArr.pushMap(
                        Arguments.createMap().apply {
                            putString("packageName", item.packageName)
                            putString("appLabel", item.appLabel)
                            putInt("attemptCount", item.attemptCount)
                        }
                    )
                }
                val last7DaysArr = Arguments.createArray()
                stats.last7Days.forEach { day ->
                    last7DaysArr.pushMap(
                        Arguments.createMap().apply {
                            putString("dateIso", day.dateIso)
                            putString("dayLabel", day.dayLabel)
                            putInt("count", day.count)
                        }
                    )
                }
                val recentArr = Arguments.createArray()
                stats.recentAttempts.forEach { attempt ->
                    recentArr.pushMap(
                        Arguments.createMap().apply {
                            putString("packageName", attempt.packageName)
                            putString("appLabel", attempt.appLabel)
                            putDouble("timestampMs", attempt.timestampMs.toDouble())
                            putBoolean("wasEmergencyUnlocked", attempt.wasEmergencyUnlocked)
                        }
                    )
                }
                val map = Arguments.createMap().apply {
                    putInt("todayAttempts", stats.todayAttempts)
                    putInt("totalAttempts", stats.totalAttempts)
                    putInt("estimatedMinutesSaved", stats.estimatedMinutesSaved)
                    putInt("streakDays", stats.streakDays)
                    putArray("perApp", perAppArr)
                    putArray("last7Days", last7DaysArr)
                    putArray("recentAttempts", recentArr)
                }
                promise.resolve(map)
            } catch (e: Exception) {
                promise.reject("GET_STATS_ERROR", e)
            }
        }
    }

    @ReactMethod
    fun consumePendingEmergencyPackage(promise: Promise) {
        try {
            val pkg = RuleStore.getPendingEmergencyPackage(reactContext)
            if (pkg != null) {
                RuleStore.setPendingEmergencyPackage(reactContext, null)
            }
            promise.resolve(pkg)
        } catch (e: Exception) {
            promise.reject("PENDING_EMERGENCY_ERROR", e)
        }
    }

    @ReactMethod
    fun getDeviceManufacturer(promise: Promise) {
        promise.resolve(Build.MANUFACTURER ?: "Android")
    }

    private fun launchSettingsIntent(intent: Intent, promise: Promise) {
        try {
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("OPEN_SETTINGS_ERROR", e)
        }
    }

    private fun ruleToWritableMap(rule: BlockRule): WritableMap = Arguments.createMap().apply {
        putString("packageName", rule.packageName)
        putString("appLabel", rule.appLabel)
        putInt("startMinutes", rule.startMinutes)
        putInt("endMinutes", rule.endMinutes)
        putInt("daysBitmask", rule.daysBitmask)
        putString("reason", rule.reason)
        putBoolean("isEnabled", rule.isEnabled)
        if (rule.temporaryUnlockUntilMs != null) {
            putDouble("temporaryUnlockUntilMs", rule.temporaryUnlockUntilMs.toDouble())
        } else {
            putNull("temporaryUnlockUntilMs")
        }
        putDouble("updatedAtMs", rule.updatedAtMs.toDouble())
    }

    private fun resolveHomePackage(pm: PackageManager): String? {
        val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.resolveActivity(homeIntent, PackageManager.ResolveInfoFlags.of(0))
        } else {
            @Suppress("DEPRECATION")
            pm.resolveActivity(homeIntent, 0)
        }
        return info?.activityInfo?.packageName
    }

    private fun drawableToBase64Uri(drawable: Drawable): String {
        val size = 72
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        val stream = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 85, stream)
        val encoded = Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
        return "data:image/png;base64,$encoded"
    }

    companion object {
        private val SUGGESTED_SOCIAL_PACKAGES = setOf(
            "com.zhiliaoapp.musically",
            "com.ss.android.ugc.trill",
            "com.instagram.android",
            "com.instagram.barcelona",
            "com.google.android.youtube",
            "com.facebook.katana",
            "com.facebook.lite",
            "com.facebook.orca",
            "com.twitter.android",
            "com.snapchat.android",
            "com.reddit.frontpage",
            "org.telegram.messenger",
            "com.pinterest"
        )
    }
}

