package com.islamicai.app.prayer

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.islamicai.app.MainActivity
import com.islamicai.app.R

class DailyQuoteReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        showDailyQuoteNotification(context)
        AdhanAlarmScheduler.scheduleDailyQuote(context)
    }

    companion object {
        private const val CHANNEL_ID = "daily_quote_channel"
        private const val NOTIFICATION_ID = 3001

        fun showDailyQuoteNotification(context: Context) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Ayat & Hadits Harian",
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = "Notifikasi harian berisi ayat Al-Qur'an atau hadits pilihan"
                }
                manager.createNotificationChannel(channel)
            }

            val quote = DailyQuoteProvider.getQuoteForDate()
            val openIntent = PendingIntent.getActivity(
                context,
                30,
                Intent(context, MainActivity::class.java).apply {
                    putExtra("open_tab", quote.targetTab)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                },
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_launcher)
                .setContentTitle("Renungan Harian • ${quote.source}")
                .setContentText(quote.text)
                .setStyle(NotificationCompat.BigTextStyle().bigText(quote.text))
                .setAutoCancel(true)
                .setContentIntent(openIntent)
                .build()

            manager.notify(NOTIFICATION_ID, notification)
        }
    }
}
