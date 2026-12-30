package com.timeprotector.blocker

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.timeprotector.MainActivity
import com.timeprotector.R

object NotificationHelper {
    const val CHANNEL_SERVICE = "timeprotector_service"
    const val CHANNEL_RELEASE = "timeprotector_release"
    const val FG_NOTIFICATION_ID = 1001

    fun createChannels(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

        val serviceChannel = NotificationChannel(
            CHANNEL_SERVICE,
            context.getString(R.string.notification_channel_service),
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = context.getString(R.string.notification_channel_service_desc)
            setShowBadge(false)
        }

        val releaseChannel = NotificationChannel(
            CHANNEL_RELEASE,
            context.getString(R.string.notification_channel_release),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = context.getString(R.string.notification_channel_release_desc)
        }

        manager.createNotificationChannel(serviceChannel)
        manager.createNotificationChannel(releaseChannel)
    }

    fun buildForegroundNotification(context: Context, activeRulesCount: Int): Notification {
        val tapIntent = PendingIntent.getActivity(
            context,
            0,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(context, CHANNEL_SERVICE)
            .setSmallIcon(R.drawable.ic_lock_shield)
            .setContentTitle(context.getString(R.string.fg_notification_title))
            .setContentText(context.getString(R.string.fg_notification_text_count, activeRulesCount))
            .setContentIntent(tapIntent)
            .setOngoing(true)
            .setSilent(true)
            .build()
    }

    fun postReleaseNotification(context: Context, packageName: String, appLabel: String) {
        postAlertNotification(
            context = context,
            notificationId = (packageName.hashCode() and 0x7FFFFFFF) + 2000,
            title = context.getString(R.string.release_notification_title, appLabel),
            text = context.getString(R.string.release_notification_text)
        )
    }

    fun postRelockNotification(context: Context, packageName: String, appLabel: String) {
        postAlertNotification(
            context = context,
            notificationId = ((packageName.hashCode() xor 0x1234) and 0x7FFFFFFF) + 3000,
            title = context.getString(R.string.relock_notification_title, appLabel),
            text = context.getString(R.string.relock_notification_text)
        )
    }

    private fun postAlertNotification(
        context: Context,
        notificationId: Int,
        title: String,
        text: String
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        val tapIntent = PendingIntent.getActivity(
            context,
            notificationId,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val notification = NotificationCompat.Builder(context, CHANNEL_RELEASE)
            .setSmallIcon(R.drawable.ic_lock_shield)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(tapIntent)
            .setAutoCancel(true)
            .build()

        try {
            NotificationManagerCompat.from(context).notify(notificationId, notification)
        } catch (_: SecurityException) {
        }
    }

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }
}

