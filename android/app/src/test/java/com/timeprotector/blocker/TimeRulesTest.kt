package com.timeprotector.blocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.DayOfWeek
import java.time.LocalDateTime

class TimeRulesTest {

    @Test
    fun overnightRangeMatchesReadmeTruthTable() {
        val start = 21 * 60 // 21:00
        val end = 6 * 60    // 06:00

        assertFalse(TimeRules.isBlockedNow(start, end, 20 * 60 + 59)) // 20:59
        assertTrue(TimeRules.isBlockedNow(start, end, 21 * 60))       // 21:00
        assertTrue(TimeRules.isBlockedNow(start, end, 23 * 60 + 30))  // 23:30
        assertTrue(TimeRules.isBlockedNow(start, end, 2 * 60))        // 02:00
        assertFalse(TimeRules.isBlockedNow(start, end, 6 * 60))       // 06:00
        assertFalse(TimeRules.isBlockedNow(start, end, 7 * 60))       // 07:00
    }

    @Test
    fun sameDayRangeUsesHalfOpenInterval() {
        val start = 8 * 60
        val end = 12 * 60

        assertFalse(TimeRules.isBlockedNow(start, end, 7 * 60 + 59))
        assertTrue(TimeRules.isBlockedNow(start, end, 8 * 60))
        assertTrue(TimeRules.isBlockedNow(start, end, 11 * 60 + 59))
        assertFalse(TimeRules.isBlockedNow(start, end, 12 * 60))
    }

    @Test
    fun overnightRuleAnchoredToStartDayContinuesPastMidnight() {
        val fridayOnlyRule = BlockRuleSchedule(
            startMinutes = 21 * 60,
            endMinutes = 6 * 60,
            daysBitmask = DayMask.bitFor(DayOfWeek.FRIDAY),
            isEnabled = true
        )

        val fridayEvening = LocalDateTime.of(2026, 12, 25, 22, 30)
        val saturdayEarlyMorning = LocalDateTime.of(2026, 12, 26, 2, 0)
        val saturdayRelease = LocalDateTime.of(2026, 12, 26, 6, 0)
        val thursdayNight = LocalDateTime.of(2026, 12, 24, 22, 0)

        assertTrue(TimeRules.isRuleBlockedAt(fridayOnlyRule, fridayEvening, 1_000L))
        assertTrue(TimeRules.isRuleBlockedAt(fridayOnlyRule, saturdayEarlyMorning, 1_000L))
        assertFalse(TimeRules.isRuleBlockedAt(fridayOnlyRule, saturdayRelease, 1_000L))
        assertFalse(TimeRules.isRuleBlockedAt(fridayOnlyRule, thursdayNight, 1_000L))
    }

    @Test
    fun temporaryEmergencyUnlockPausesBlockUntilExpiry() {
        val rule = BlockRuleSchedule(
            startMinutes = 21 * 60,
            endMinutes = 6 * 60,
            daysBitmask = DayMask.ALL_DAYS,
            isEnabled = true,
            temporaryUnlockUntilMs = 500_000L
        )
        val night = LocalDateTime.of(2026, 12, 25, 23, 0)

        assertFalse(TimeRules.isRuleBlockedAt(rule, night, 499_999L))
        assertTrue(TimeRules.isRuleBlockedAt(rule, night, 500_000L))
    }

    @Test
    fun activeSessionReleaseTimeReturnsExactMorningRelease() {
        val rule = BlockRuleSchedule(
            startMinutes = 21 * 60,
            endMinutes = 6 * 60,
            daysBitmask = DayMask.ALL_DAYS,
            isEnabled = true
        )
        val fridayNight = LocalDateTime.of(2026, 12, 25, 22, 15)
        val saturdayEarly = LocalDateTime.of(2026, 12, 26, 2, 15)

        assertEquals(
            LocalDateTime.of(2026, 12, 26, 6, 0),
            TimeRules.activeSessionReleaseTime(rule, fridayNight)
        )
        assertEquals(
            LocalDateTime.of(2026, 12, 26, 6, 0),
            TimeRules.activeSessionReleaseTime(rule, saturdayEarly)
        )
        assertNull(
            TimeRules.activeSessionReleaseTime(rule.copy(isEnabled = false), fridayNight)
        )
    }
}

