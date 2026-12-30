package com.timeprotector.blocker

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.IBinder
import androidx.core.content.ContextCompat

class WatcherForegroundService : Service() {

    private val storeListener: () -> Unit = { updateOrStop() }

    override fun onCreate() {
        super.onCreate()
        NotificationHelper.createChannels(this)
        val enabledCount = RuleStore.getEnabledRules(this).size
        startForeground(
            NotificationHelper.FG_NOTIFICATION_ID,
            NotificationHelper.buildForegroundNotification(this, enabledCount)
        )
        RuleStore.addChangeListener(storeListener)
        if (enabledCount == 0) {
            stopSelf()
        }
    }

    private fun updateOrStop() {
        val enabledCount = RuleStore.getEnabledRules(this).size
        if (enabledCount == 0) {
            stopSelf()
            return
        }
        val manager = getSystemService(NOTIFICATION_SERVICE) as? NotificationManager
        manager?.notify(
            NotificationHelper.FG_NOTIFICATION_ID,
            NotificationHelper.buildForegroundNotification(this, enabledCount)
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        super.onDestroy()
        RuleStore.removeChangeListener(storeListener)
    }

    companion object {
        fun start(context: Context) {
            val intent = Intent(context, WatcherForegroundService::class.java)
            runCatching { ContextCompat.startForegroundService(context, intent) }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, WatcherForegroundService::class.java))
        }
    }
}

