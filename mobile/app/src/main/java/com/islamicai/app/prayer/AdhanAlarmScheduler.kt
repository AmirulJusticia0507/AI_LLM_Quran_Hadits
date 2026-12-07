package com.islamicai.app.prayer

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.service.quicksettings.TileService
import com.islamicai.app.MainActivity
import com.islamicai.app.widget.PrayerWidgetProvider
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

object AdhanAlarmScheduler {
    const val EXTRA_PRAYER_NAME = "extra_prayer_name"
    const val EXTRA_PRAYER_TIME = "extra_prayer_time"
    private const val DAILY_QUOTE_REQUEST_CODE = 901

    fun canScheduleExactAlarms(context: Context): Boolean {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }
    }

    fun rescheduleAll(context: Context) {
        scheduleNextAdhan(context)
        scheduleDailyQuote(context)
        PrayerWidgetProvider.updateAllWidgets(context)
        TileService.requestListeningState(
            context,
            ComponentName(context, AdhanTileService::class.java)
        )
    }

    fun scheduleNextAdhan(context: Context) {
        val prefs = PrayerPreferences(context)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        cancelAllAdhanAlarms(context, alarmManager)

        if (!prefs.adhanEnabled) return

        val city = prefs.getSelectedCity()
        val now = LocalDateTime.now()
        val candidate = findNextEnabledPrayer(now, city, prefs) ?: return
        val triggerAtMillis = candidate.dateTime
            .atZone(ZoneId.systemDefault())
            .toInstant()
            .toEpochMilli()

        val alarmIntent = Intent(context, AdhanAlarmReceiver::class.java).apply {
            putExtra(EXTRA_PRAYER_NAME, candidate.prayer.displayName)
            putExtra(EXTRA_PRAYER_TIME, candidate.formattedTime)
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            candidate.prayer.requestCode,
            alarmIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val showIntent = PendingIntent.getActivity(
            context,
            candidate.prayer.requestCode,
            Intent(context, MainActivity::class.java).apply {
                putExtra("open_tab", "prayer")
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        if (canScheduleExactAlarms(context)) {
            val clockInfo = AlarmManager.AlarmClockInfo(triggerAtMillis, showIntent)
            alarmManager.setAlarmClock(clockInfo, pendingIntent)
        } else {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
        }
    }

    fun scheduleDailyQuote(context: Context) {
        val prefs = PrayerPreferences(context)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, DailyQuoteReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            DAILY_QUOTE_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarmManager.cancel(pendingIntent)

        if (!prefs.dailyQuoteEnabled) return

        val now = LocalDateTime.now()
        var target = LocalDateTime.of(
            LocalDate.now(),
            java.time.LocalTime.of(prefs.dailyQuoteHour, prefs.dailyQuoteMinute)
        )
        if (!target.isAfter(now)) {
            target = target.plusDays(1)
        }
        val triggerAtMillis = target.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()

        if (canScheduleExactAlarms(context)) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        } else {
            alarmManager.setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        }
    }

    private fun cancelAllAdhanAlarms(context: Context, alarmManager: AlarmManager) {
        PrayerName.entries.forEach { prayer ->
            val pending = PendingIntent.getBroadcast(
                context,
                prayer.requestCode,
                Intent(context, AdhanAlarmReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            alarmManager.cancel(pending)
        }
    }

    private fun findNextEnabledPrayer(
        now: LocalDateTime,
        city: CityLocation,
        prefs: PrayerPreferences
    ): NextPrayerInfo? {
        for (dayOffset in 0L..1L) {
            val date = now.toLocalDate().plusDays(dayOffset)
            val entries = PrayerTimeCalculator.calculateForDate(date, city)
            for (entry in entries) {
                if (!prefs.isPrayerEnabled(entry.prayer)) continue
                val dt = LocalDateTime.of(date, entry.time)
                if (dt.isAfter(now)) {
                    return NextPrayerInfo(entry.prayer, dt, entry.formatted)
                }
            }
        }
        return null
    }
}
