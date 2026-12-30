package com.timeprotector.blocker

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

data class BlockRule(
    val packageName: String,
    val appLabel: String,
    val startMinutes: Int,
    val endMinutes: Int,
    val daysBitmask: Int,
    val reason: String,
    val isEnabled: Boolean = true,
    val temporaryUnlockUntilMs: Long? = null,
    val updatedAtMs: Long = System.currentTimeMillis()
) {
    fun toSchedule(): BlockRuleSchedule = BlockRuleSchedule(
        startMinutes = startMinutes,
        endMinutes = endMinutes,
        daysBitmask = daysBitmask,
        isEnabled = isEnabled,
        temporaryUnlockUntilMs = temporaryUnlockUntilMs
    )

    fun toJson(): JSONObject = JSONObject().apply {
        put("packageName", packageName)
        put("appLabel", appLabel)
        put("startMinutes", startMinutes)
        put("endMinutes", endMinutes)
        put("daysBitmask", daysBitmask)
        put("reason", reason)
        put("isEnabled", isEnabled)
        if (temporaryUnlockUntilMs != null) {
            put("temporaryUnlockUntilMs", temporaryUnlockUntilMs)
        } else {
            put("temporaryUnlockUntilMs", JSONObject.NULL)
        }
        put("updatedAtMs", updatedAtMs)
    }

    companion object {
        fun fromJson(obj: JSONObject): BlockRule = BlockRule(
            packageName = obj.getString("packageName"),
            appLabel = obj.optString("appLabel", obj.getString("packageName")),
            startMinutes = obj.getInt("startMinutes"),
            endMinutes = obj.getInt("endMinutes"),
            daysBitmask = obj.optInt("daysBitmask", DayMask.ALL_DAYS),
            reason = obj.optString("reason", ""),
            isEnabled = obj.optBoolean("isEnabled", true),
            temporaryUnlockUntilMs = if (obj.isNull("temporaryUnlockUntilMs")) null else obj.optLong("temporaryUnlockUntilMs"),
            updatedAtMs = obj.optLong("updatedAtMs", System.currentTimeMillis())
        )
    }
}

data class BlockAttempt(
    val packageName: String,
    val appLabel: String,
    val timestampMs: Long,
    val wasEmergencyUnlocked: Boolean
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("packageName", packageName)
        put("appLabel", appLabel)
        put("timestampMs", timestampMs)
        put("wasEmergencyUnlocked", wasEmergencyUnlocked)
    }

    companion object {
        fun fromJson(obj: JSONObject): BlockAttempt = BlockAttempt(
            packageName = obj.getString("packageName"),
            appLabel = obj.optString("appLabel", obj.getString("packageName")),
            timestampMs = obj.getLong("timestampMs"),
            wasEmergencyUnlocked = obj.optBoolean("wasEmergencyUnlocked", false)
        )
    }
}

data class NativeSettings(
    val strictModeEnabled: Boolean,
    val emergencyUnlockDailyLimit: Int,
    val remainingEmergencyUnlocksToday: Int
)

data class AppAttemptCount(
    val packageName: String,
    val appLabel: String,
    val attemptCount: Int
)

data class DailyAttemptCount(
    val dateIso: String,
    val dayLabel: String,
    val count: Int
)

data class StatsSummary(
    val todayAttempts: Int,
    val totalAttempts: Int,
    val estimatedMinutesSaved: Int,
    val streakDays: Int,
    val perApp: List<AppAttemptCount>,
    val last7Days: List<DailyAttemptCount>,
    val recentAttempts: List<BlockAttempt>
)

/**
 * Native source of truth for rules, attempt logs, and strict/emergency state.
 * Backed by SharedPreferences so blocking continues even when the JS engine is stopped.
 */
object RuleStore {
    private const val PREFS_NAME = "timeprotector_native_store"
    private const val KEY_RULES = "rules_json"
    private const val KEY_ATTEMPTS = "attempts_json"
    private const val KEY_STRICT_MODE = "strict_mode_enabled"
    private const val KEY_EMERGENCY_LIMIT = "emergency_daily_limit"
    private const val KEY_EMERGENCY_USED = "emergency_used_today"
    private const val KEY_EMERGENCY_DATE = "emergency_used_date"
    private const val KEY_PENDING_EMERGENCY_PKG = "pending_emergency_pkg"
    private const val MAX_ATTEMPT_HISTORY = 1000
    private const val EMERGENCY_UNLOCK_MS = 5 * 60 * 1000L

    private val lock = Any()
    private val listeners = mutableSetOf<() -> Unit>()

    fun addChangeListener(listener: () -> Unit) {
        synchronized(lock) { listeners.add(listener) }
    }

    fun removeChangeListener(listener: () -> Unit) {
        synchronized(lock) { listeners.remove(listener) }
    }

    private fun notifyListeners() {
        val snapshot = synchronized(lock) { listeners.toList() }
        snapshot.forEach { it() }
    }

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getRules(context: Context): List<BlockRule> = synchronized(lock) {
        val raw = prefs(context).getString(KEY_RULES, "[]") ?: "[]"
        val arr = runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
        val result = ArrayList<BlockRule>(arr.length())
        for (i in 0 until arr.length()) {
            runCatching { BlockRule.fromJson(arr.getJSONObject(i)) }
                .getOrNull()
                ?.let { result.add(it) }
        }
        result.sortedBy { it.appLabel.lowercase() }
    }

    fun getEnabledRules(context: Context): List<BlockRule> =
        getRules(context).filter { it.isEnabled }

    fun getRule(context: Context, packageName: String): BlockRule? =
        getRules(context).firstOrNull { it.packageName == packageName }

    fun upsertRule(context: Context, rule: BlockRule): Boolean {
        synchronized(lock) {
            val rules = getRules(context).toMutableList()
            val idx = rules.indexOfFirst { it.packageName == rule.packageName }
            if (idx >= 0 && isRuleStrictLocked(context, rules[idx])) {
                return false
            }
            if (idx >= 0) {
                val existing = rules[idx]
                rules[idx] = rule.copy(temporaryUnlockUntilMs = existing.temporaryUnlockUntilMs)
            } else {
                rules.add(rule)
            }
            saveRulesLocked(context, rules)
        }
        notifyListeners()
        return true
    }

    fun setRuleEnabled(context: Context, packageName: String, enabled: Boolean): Boolean {
        synchronized(lock) {
            val rules = getRules(context).toMutableList()
            val idx = rules.indexOfFirst { it.packageName == packageName }
            if (idx < 0) return false
            if (!enabled && isRuleStrictLocked(context, rules[idx])) return false
            rules[idx] = rules[idx].copy(isEnabled = enabled, updatedAtMs = System.currentTimeMillis())
            saveRulesLocked(context, rules)
        }
        notifyListeners()
        return true
    }

    fun deleteRule(context: Context, packageName: String): Boolean {
        synchronized(lock) {
            val rules = getRules(context).toMutableList()
            val existing = rules.firstOrNull { it.packageName == packageName } ?: return false
            if (isRuleStrictLocked(context, existing)) return false
            rules.removeAll { it.packageName == packageName }
            saveRulesLocked(context, rules)
        }
        notifyListeners()
        return true
    }

    fun clearTemporaryUnlock(context: Context, packageName: String) {
        synchronized(lock) {
            val rules = getRules(context).toMutableList()
            val idx = rules.indexOfFirst { it.packageName == packageName }
            if (idx >= 0) {
                rules[idx] = rules[idx].copy(
                    temporaryUnlockUntilMs = null,
                    updatedAtMs = System.currentTimeMillis()
                )
                saveRulesLocked(context, rules)
            }
        }
        notifyListeners()
    }

    fun isRuleStrictLocked(context: Context, rule: BlockRule): Boolean {
        val strict = prefs(context).getBoolean(KEY_STRICT_MODE, false)
        if (!strict) return false
        return TimeRules.isRuleBlockedAt(rule.toSchedule(), LocalDateTime.now(), System.currentTimeMillis())
    }

    fun getSettings(context: Context): NativeSettings = synchronized(lock) {
        val p = prefs(context)
        val strict = p.getBoolean(KEY_STRICT_MODE, false)
        val limit = p.getInt(KEY_EMERGENCY_LIMIT, 2)
        val today = LocalDate.now().toString()
        val lastDate = p.getString(KEY_EMERGENCY_DATE, "") ?: ""
        val used = if (lastDate == today) p.getInt(KEY_EMERGENCY_USED, 0) else 0
        NativeSettings(
            strictModeEnabled = strict,
            emergencyUnlockDailyLimit = limit,
            remainingEmergencyUnlocksToday = (limit - used).coerceAtLeast(0)
        )
    }

    fun setStrictMode(context: Context, enabled: Boolean): Boolean {
        synchronized(lock) {
            val currentlyStrict = prefs(context).getBoolean(KEY_STRICT_MODE, false)
            if (currentlyStrict && !enabled && hasAnyActivelyBlockedRule(context)) {
                return false
            }
            prefs(context).edit().putBoolean(KEY_STRICT_MODE, enabled).apply()
        }
        notifyListeners()
        return true
    }

    fun setEmergencyUnlockDailyLimit(context: Context, limit: Int): Boolean {
        synchronized(lock) {
            if (prefs(context).getBoolean(KEY_STRICT_MODE, false) && hasAnyActivelyBlockedRule(context)) {
                return false
            }
            prefs(context).edit().putInt(KEY_EMERGENCY_LIMIT, limit.coerceIn(0, 5)).apply()
        }
        notifyListeners()
        return true
    }

    fun hasAnyActivelyBlockedRule(context: Context): Boolean {
        val now = LocalDateTime.now()
        val nowMs = System.currentTimeMillis()
        return getEnabledRules(context).any { TimeRules.isRuleBlockedAt(it.toSchedule(), now, nowMs) }
    }

    fun triggerEmergencyUnlock(context: Context, packageName: String): Long? {
        val unlockUntilMs: Long
        synchronized(lock) {
            val settings = getSettings(context)
            if (settings.strictModeEnabled || settings.remainingEmergencyUnlocksToday <= 0) {
                return null
            }
            val rules = getRules(context).toMutableList()
            val idx = rules.indexOfFirst { it.packageName == packageName }
            if (idx < 0) return null

            val nowMs = System.currentTimeMillis()
            unlockUntilMs = nowMs + EMERGENCY_UNLOCK_MS
            val rule = rules[idx]
            rules[idx] = rule.copy(temporaryUnlockUntilMs = unlockUntilMs, updatedAtMs = nowMs)
            saveRulesLocked(context, rules)

            val p = prefs(context)
            val today = LocalDate.now().toString()
            val lastDate = p.getString(KEY_EMERGENCY_DATE, "") ?: ""
            val prevUsed = if (lastDate == today) p.getInt(KEY_EMERGENCY_USED, 0) else 0
            p.edit()
                .putString(KEY_EMERGENCY_DATE, today)
                .putInt(KEY_EMERGENCY_USED, prevUsed + 1)
                .apply()

            recordAttemptLocked(
                context,
                BlockAttempt(
                    packageName = rule.packageName,
                    appLabel = rule.appLabel,
                    timestampMs = nowMs,
                    wasEmergencyUnlocked = true
                )
            )
        }
        notifyListeners()
        return unlockUntilMs
    }

    fun recordAttempt(context: Context, attempt: BlockAttempt) {
        synchronized(lock) {
            recordAttemptLocked(context, attempt)
        }
    }

    fun getStats(context: Context): StatsSummary = synchronized(lock) {
        val attempts = getAttemptsLocked(context)
        val zone = ZoneId.systemDefault()
        val startOfTodayMs = LocalDate.now().atStartOfDay(zone).toInstant().toEpochMilli()
        val todayCount = attempts.count { it.timestampMs >= startOfTodayMs }
        val totalCount = attempts.size

        val grouped = attempts
            .groupBy { it.packageName }
            .map { (pkg, list) ->
                AppAttemptCount(
                    packageName = pkg,
                    appLabel = list.lastOrNull()?.appLabel ?: pkg,
                    attemptCount = list.size
                )
            }
            .sortedByDescending { it.attemptCount }

        val streakDays = calculateStreakDays(attempts.map { it.timestampMs })
        val countsByDay = attempts
            .groupBy { Instant.ofEpochMilli(it.timestampMs).atZone(zone).toLocalDate() }
            .mapValues { (_, list) -> list.size }
        val today = LocalDate.now()
        val last7Days = (6L downTo 0L).map { daysAgo ->
            val date = today.minusDays(daysAgo)
            val label = date.dayOfWeek.getDisplayName(
                java.time.format.TextStyle.SHORT,
                java.util.Locale.getDefault()
            )
            DailyAttemptCount(
                dateIso = date.toString(),
                dayLabel = label,
                count = countsByDay[date] ?: 0
            )
        }
        val recentAttempts = attempts.sortedByDescending { it.timestampMs }.take(20)

        StatsSummary(
            todayAttempts = todayCount,
            totalAttempts = totalCount,
            estimatedMinutesSaved = totalCount * 8,
            streakDays = streakDays,
            perApp = grouped,
            last7Days = last7Days,
            recentAttempts = recentAttempts
        )
    }

    fun setPendingEmergencyPackage(context: Context, packageName: String?) {
        prefs(context).edit().apply {
            if (packageName.isNullOrBlank()) remove(KEY_PENDING_EMERGENCY_PKG)
            else putString(KEY_PENDING_EMERGENCY_PKG, packageName)
        }.apply()
    }

    fun getPendingEmergencyPackage(context: Context): String? =
        prefs(context).getString(KEY_PENDING_EMERGENCY_PKG, null)

    private fun saveRulesLocked(context: Context, rules: List<BlockRule>) {
        val arr = JSONArray()
        rules.forEach { arr.put(it.toJson()) }
        prefs(context).edit().putString(KEY_RULES, arr.toString()).apply()
    }

    private fun getAttemptsLocked(context: Context): MutableList<BlockAttempt> {
        val raw = prefs(context).getString(KEY_ATTEMPTS, "[]") ?: "[]"
        val arr = runCatching { JSONArray(raw) }.getOrElse { JSONArray() }
        val result = ArrayList<BlockAttempt>(arr.length())
        for (i in 0 until arr.length()) {
            runCatching { BlockAttempt.fromJson(arr.getJSONObject(i)) }
                .getOrNull()
                ?.let { result.add(it) }
        }
        return result
    }

    private fun recordAttemptLocked(context: Context, attempt: BlockAttempt) {
        val attempts = getAttemptsLocked(context)
        attempts.add(attempt)
        val trimmed = if (attempts.size > MAX_ATTEMPT_HISTORY) {
            attempts.takeLast(MAX_ATTEMPT_HISTORY)
        } else {
            attempts
        }
        val arr = JSONArray()
        trimmed.forEach { arr.put(it.toJson()) }
        prefs(context).edit().putString(KEY_ATTEMPTS, arr.toString()).apply()
    }

    private fun calculateStreakDays(timestamps: List<Long>): Int {
        if (timestamps.isEmpty()) return 0
        val zone = ZoneId.systemDefault()
        val distinctDays = timestamps
            .map { Instant.ofEpochMilli(it).atZone(zone).toLocalDate() }
            .distinct()
            .sortedDescending()
        var cursor = LocalDate.now()
        if (distinctDays.firstOrNull() != cursor) {
            cursor = cursor.minusDays(1)
            if (distinctDays.firstOrNull() != cursor) return 0
        }
        var streak = 0
        for (day in distinctDays) {
            if (day == cursor) {
                streak++
                cursor = cursor.minusDays(1)
            } else if (day.isBefore(cursor)) {
                break
            }
        }
        return streak
    }
}

