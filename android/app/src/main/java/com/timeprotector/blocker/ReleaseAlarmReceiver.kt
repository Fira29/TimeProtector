package com.timeprotector.blocker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ReleaseAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val packageName = intent.getStringExtra(EXTRA_PACKAGE_NAME) ?: return
        val appLabel = intent.getStringExtra(EXTRA_APP_LABEL).orEmpty().ifBlank { packageName }

        when (intent.action) {
            ACTION_RELEASE_NOTIFY -> {
                NotificationHelper.postReleaseNotification(context, packageName, appLabel)
            }
            ACTION_RELOCK_NOTIFY -> {
                RuleStore.clearTemporaryUnlock(context, packageName)
                NotificationHelper.postRelockNotification(context, packageName, appLabel)
            }
        }
    }

    companion object {
        const val ACTION_RELEASE_NOTIFY = "com.timeprotector.ACTION_RELEASE_NOTIFY"
        const val ACTION_RELOCK_NOTIFY = "com.timeprotector.ACTION_RELOCK_NOTIFY"
        const val EXTRA_PACKAGE_NAME = "extra_package_name"
        const val EXTRA_APP_LABEL = "extra_app_label"
    }
}

