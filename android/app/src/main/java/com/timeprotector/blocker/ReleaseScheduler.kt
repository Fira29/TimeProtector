package com.timeprotector.blocker

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.time.LocalDateTime
import java.time.ZoneId

object ReleaseScheduler {

    fun scheduleReleaseForRule(
        context: Context,
        rule: BlockRule,
        now: LocalDateTime = LocalDateTime.now()
    ) {
        val releaseTime = TimeRules.activeSessionReleaseTime(rule.toSchedule(), now)
        if (releaseTime == null) {
            cancelReleaseAlarm(context, rule.packageName)
            return
        }
        val triggerAtMs = releaseTime.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        if (triggerAtMs <= System.currentTimeMillis()) return

        val pendingIntent = buildPendingIntent(
            context = context,
            action = ReleaseAlarmReceiver.ACTION_RELEASE_NOTIFY,
            packageName = rule.packageName,
            appLabel = rule.appLabel,
            requestCode = releaseRequestCode(rule.packageName)
        )
        scheduleExactOrFallback(context, triggerAtMs, pendingIntent)
    }

    fun scheduleEmergencyRelock(
        context: Context,
        packageName: String,
        appLabel: String,
        unlockUntilMs: Long
    ) {
        if (unlockUntilMs <= System.currentTimeMillis()) return
        val pendingIntent = buildPendingIntent(
            context = context,
            action = ReleaseAlarmReceiver.ACTION_RELOCK_NOTIFY,
            packageName = packageName,
            appLabel = appLabel,
            requestCode = relockRequestCode(packageName)
        )
        scheduleExactOrFallback(context, unlockUntilMs, pendingIntent)
    }

    fun cancelReleaseAlarm(context: Context, packageName: String) {
        val manager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val pendingIntent = buildPendingIntent(
            context = context,
            action = ReleaseAlarmReceiver.ACTION_RELEASE_NOTIFY,
            packageName = packageName,
            appLabel = "",
            requestCode = releaseRequestCode(packageName)
        )
        manager.cancel(pendingIntent)
    }

    fun rescheduleAll(
        context: Context,
        rules: List<BlockRule>,
        now: LocalDateTime = LocalDateTime.now()
    ) {
        for (rule in rules) {
            if (rule.isEnabled) {
                scheduleReleaseForRule(context, rule, now)
            } else {
                cancelReleaseAlarm(context, rule.packageName)
            }
        }
    }

    private fun scheduleExactOrFallback(
        context: Context,
        triggerAtMs: Long,
        pendingIntent: PendingIntent
    ) {
        val manager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            manager.canScheduleExactAlarms()
        } else {
            true
        }
        try {
            if (canExact) {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            } else {
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
            }
        } catch (_: SecurityException) {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pendingIntent)
        }
    }

    private fun buildPendingIntent(
        context: Context,
        action: String,
        packageName: String,
        appLabel: String,
        requestCode: Int
    ): PendingIntent {
        val intent = Intent(context, ReleaseAlarmReceiver::class.java).apply {
            this.action = action
            putExtra(ReleaseAlarmReceiver.EXTRA_PACKAGE_NAME, packageName)
            putExtra(ReleaseAlarmReceiver.EXTRA_APP_LABEL, appLabel)
        }
        return PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun releaseRequestCode(packageName: String): Int =
        packageName.hashCode() and 0x7FFFFFFF

    private fun relockRequestCode(packageName: String): Int =
        (packageName.hashCode() xor 0x5A5A5A5A) and 0x7FFFFFFF
}

