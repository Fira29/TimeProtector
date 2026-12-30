package com.timeprotector.blocker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action != Intent.ACTION_BOOT_COMPLETED && action != Intent.ACTION_MY_PACKAGE_REPLACED) {
            return
        }

        val enabledRules = RuleStore.getEnabledRules(context)
        ReleaseScheduler.rescheduleAll(context, enabledRules)
        if (enabledRules.isNotEmpty()) {
            WatcherForegroundService.start(context)
        }
    }
}

