package com.islamicai.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.islamicai.app.MainActivity
import com.islamicai.app.R
import com.islamicai.app.prayer.DailyQuoteProvider
import com.islamicai.app.prayer.PrayerName
import com.islamicai.app.prayer.PrayerPreferences
import com.islamicai.app.prayer.PrayerTimeCalculator
import java.time.LocalDate
import java.time.LocalDateTime

class PrayerWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId)
        }
    }

    companion object {
        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, PrayerWidgetProvider::class.java)
            )
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
        }

        private fun updateSingleWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val prefs = PrayerPreferences(context)
            val city = prefs.getSelectedCity()
            val today = LocalDate.now()
            val entries = PrayerTimeCalculator.calculateForDate(today, city)
            val next = PrayerTimeCalculator.getNextPrayer(LocalDateTime.now(), city)
            val quote = DailyQuoteProvider.getQuoteForDate(today)

            val views = RemoteViews(context.packageName, R.layout.widget_prayer)
            views.setTextViewText(R.id.widget_city, "${city.name} • Jadwal Sholat")
            views.setTextViewText(
                R.id.widget_next_prayer,
                "Berikutnya: ${next.prayer.displayName} ${next.formattedTime}"
            )
            views.setTextViewText(
                R.id.widget_alarm_status,
                if (prefs.adhanEnabled) "Adzan ON" else "Adzan OFF"
            )

            val byPrayer = entries.associateBy { it.prayer }
            views.setTextViewText(R.id.widget_subuh, "Subuh\n${byPrayer[PrayerName.SUBUH]?.formatted ?: "--:--"}")
            views.setTextViewText(R.id.widget_dzuhur, "Dzuhur\n${byPrayer[PrayerName.DZUHUR]?.formatted ?: "--:--"}")
            views.setTextViewText(R.id.widget_ashar, "Ashar\n${byPrayer[PrayerName.ASHAR]?.formatted ?: "--:--"}")
            views.setTextViewText(R.id.widget_maghrib, "Maghrib\n${byPrayer[PrayerName.MAGHRIB]?.formatted ?: "--:--"}")
            views.setTextViewText(R.id.widget_isya, "Isya\n${byPrayer[PrayerName.ISYA]?.formatted ?: "--:--"}")
            views.setTextViewText(R.id.widget_quote, "${quote.source}: ${quote.text}")

            val openIntent = PendingIntent.getActivity(
                context,
                appWidgetId,
                Intent(context, MainActivity::class.java).apply {
                    putExtra("open_tab", "prayer")
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                },
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, openIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
