package com.islamicai.app.prayer

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import com.islamicai.app.MainActivity
import com.islamicai.app.R

class AdhanService : Service() {
    private var mediaPlayer: MediaPlayer? = null
    private val handler = Handler(Looper.getMainLooper())
    private val autoStopRunnable = Runnable { stopSelf() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP_ADHAN) {
            stopSelf()
            return START_NOT_STICKY
        }

        val prayerName = intent?.getStringExtra(AdhanAlarmScheduler.EXTRA_PRAYER_NAME) ?: "Sholat"
        val prayerTime = intent?.getStringExtra(AdhanAlarmScheduler.EXTRA_PRAYER_TIME) ?: ""

        ensureChannel()
        startForeground(NOTIFICATION_ID, buildNotification(prayerName, prayerTime))
        startAlarmSound()

        handler.removeCallbacks(autoStopRunnable)
        handler.postDelayed(autoStopRunnable, AUTO_STOP_DELAY_MS)
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(autoStopRunnable)
        mediaPlayer?.run {
            try {
                if (isPlaying) stop()
            } catch (_: IllegalStateException) {
            }
            release()
        }
        mediaPlayer = null
        super.onDestroy()
    }

    private fun startAlarmSound() {
        mediaPlayer?.release()
        val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        mediaPlayer = MediaPlayer().apply {
            setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            setDataSource(applicationContext, uri)
            isLooping = true
            prepare()
            start()
        }
    }

    private fun ensureChannel() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (manager.getNotificationChannel(CHANNEL_ID) == null) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Alarm Adzan",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alarm pengingat waktu sholat tepat waktu"
                setSound(null, null) // Sound is handled by MediaPlayer on USAGE_ALARM
                enableVibration(true)
            }
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(prayerName: String, prayerTime: String): Notification {
        val openIntent = PendingIntent.getActivity(
            this,
            10,
            Intent(this, MainActivity::class.java).apply {
                putExtra("open_tab", "prayer")
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = PendingIntent.getService(
            this,
            11,
            Intent(this, AdhanService::class.java).apply {
                action = ACTION_STOP_ADHAN
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = if (prayerTime.isNotBlank()) {
            "Waktu $prayerName ($prayerTime)"
        } else {
            "Waktu $prayerName"
        }

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_launcher)
            .setContentTitle(title)
            .setContentText("Saatnya menunaikan sholat $prayerName. Ketuk untuk membuka jadwal.")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .setContentIntent(openIntent)
            .addAction(0, "Matikan Alarm", stopIntent)
            .build()
    }

    companion object {
        const val CHANNEL_ID = "adhan_alarm_channel"
        const val NOTIFICATION_ID = 2001
        const val ACTION_STOP_ADHAN = "com.islamicai.app.ACTION_STOP_ADHAN"
        private const val AUTO_STOP_DELAY_MS = 120_000L
    }
}
