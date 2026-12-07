package com.islamicai.app.prayer

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class AdhanAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val prayerName = intent.getStringExtra(AdhanAlarmScheduler.EXTRA_PRAYER_NAME) ?: "Sholat"
        val prayerTime = intent.getStringExtra(AdhanAlarmScheduler.EXTRA_PRAYER_TIME) ?: ""

        val serviceIntent = Intent(context, AdhanService::class.java).apply {
            putExtra(AdhanAlarmScheduler.EXTRA_PRAYER_NAME, prayerName)
            putExtra(AdhanAlarmScheduler.EXTRA_PRAYER_TIME, prayerTime)
        }
        ContextCompat.startForegroundService(context, serviceIntent)

        // Immediately schedule the next prayer alarm and refresh widget/tile
        AdhanAlarmScheduler.rescheduleAll(context)
    }
}
