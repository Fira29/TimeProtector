package com.timeprotector.blocker

import java.time.DayOfWeek
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

data class BlockRuleSchedule(
    val startMinutes: Int,
    val endMinutes: Int,
    val daysBitmask: Int,
    val isEnabled: Boolean = true,
    val temporaryUnlockUntilMs: Long? = null
)

object DayMask {
    const val ALL_DAYS: Int = 0b1111111

    fun bitFor(day: DayOfWeek): Int = 1 shl (day.value - 1)

    fun contains(mask: Int, day: DayOfWeek): Boolean = (mask and bitFor(day)) != 0
}

object TimeRules {

    /**
     * Core minute-of-day comparison supporting both same-day and overnight ranges.
     */
    fun isBlockedNow(start: Int, end: Int, now: Int): Boolean =
        if (start <= end) now in start until end
        else now >= start || now < end

    fun isRuleBlockedAt(
        rule: BlockRuleSchedule,
        now: LocalDateTime,
        nowEpochMs: Long
    ): Boolean {
        if (!rule.isEnabled) return false
        if (rule.daysBitmask == 0) return false
        val unlockUntil = rule.temporaryUnlockUntilMs
        if (unlockUntil != null && nowEpochMs < unlockUntil) return false

        val minuteOfDay = now.hour * 60 + now.minute
        val today = now.dayOfWeek

        return if (rule.startMinutes <= rule.endMinutes) {
            DayMask.contains(rule.daysBitmask, today) &&
                minuteOfDay in rule.startMinutes until rule.endMinutes
        } else {
            val inEveningPart =
                DayMask.contains(rule.daysBitmask, today) && minuteOfDay >= rule.startMinutes
            val yesterday = today.minus(1)
            val inMorningPart =
                DayMask.contains(rule.daysBitmask, yesterday) && minuteOfDay < rule.endMinutes
            inEveningPart || inMorningPart
        }
    }

    fun activeSessionReleaseTime(
        rule: BlockRuleSchedule,
        now: LocalDateTime
    ): LocalDateTime? {
        if (!rule.isEnabled || rule.daysBitmask == 0) return null
        val minuteOfDay = now.hour * 60 + now.minute
        val today = now.dayOfWeek
        val endHour = rule.endMinutes / 60
        val endMinute = rule.endMinutes % 60

        return if (rule.startMinutes <= rule.endMinutes) {
            if (DayMask.contains(rule.daysBitmask, today) &&
                minuteOfDay in rule.startMinutes until rule.endMinutes
            ) {
                now.toLocalDate().atTime(endHour, endMinute)
            } else {
                null
            }
        } else {
            when {
                DayMask.contains(rule.daysBitmask, today) && minuteOfDay >= rule.startMinutes -> {
                    now.toLocalDate().plusDays(1).atTime(endHour, endMinute)
                }
                DayMask.contains(rule.daysBitmask, today.minus(1)) && minuteOfDay < rule.endMinutes -> {
                    now.toLocalDate().atTime(endHour, endMinute)
                }
                else -> null
            }
        }
    }

    fun formatMinutes(minutes: Int, use24Hour: Boolean = false): String {
        val clamped = minutes.coerceIn(0, 1439)
        val time = LocalDateTime.of(2026, 1, 1, clamped / 60, clamped % 60)
        val pattern = if (use24Hour) "HH:mm" else "h:mm a"
        return time.format(DateTimeFormatter.ofPattern(pattern, Locale.getDefault()))
    }
}

