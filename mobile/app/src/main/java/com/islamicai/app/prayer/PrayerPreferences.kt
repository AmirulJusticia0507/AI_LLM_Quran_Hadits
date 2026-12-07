package com.islamicai.app.prayer

import android.content.Context

class PrayerPreferences(context: Context) {
    private val prefs = context.getSharedPreferences("islamic_ai_prayer_prefs", Context.MODE_PRIVATE)

    var cityId: String
        get() = prefs.getString(KEY_CITY_ID, "jakarta") ?: "jakarta"
        set(value) = prefs.edit().putString(KEY_CITY_ID, value).apply()

    var adhanEnabled: Boolean
        get() = prefs.getBoolean(KEY_ADHAN_ENABLED, true)
        set(value) = prefs.edit().putBoolean(KEY_ADHAN_ENABLED, value).apply()

    var dailyQuoteEnabled: Boolean
        get() = prefs.getBoolean(KEY_DAILY_QUOTE_ENABLED, true)
        set(value) = prefs.edit().putBoolean(KEY_DAILY_QUOTE_ENABLED, value).apply()

    var dailyQuoteHour: Int
        get() = prefs.getInt(KEY_DAILY_QUOTE_HOUR, 6)
        set(value) = prefs.edit().putInt(KEY_DAILY_QUOTE_HOUR, value.coerceIn(0, 23)).apply()

    var dailyQuoteMinute: Int
        get() = prefs.getInt(KEY_DAILY_QUOTE_MINUTE, 30)
        set(value) = prefs.edit().putInt(KEY_DAILY_QUOTE_MINUTE, value.coerceIn(0, 59)).apply()

    fun isPrayerEnabled(prayer: PrayerName): Boolean {
        return prefs.getBoolean("prayer_enabled_${prayer.name}", true)
    }

    fun setPrayerEnabled(prayer: PrayerName, enabled: Boolean) {
        prefs.edit().putBoolean("prayer_enabled_${prayer.name}", enabled).apply()
    }

    fun getSelectedCity(): CityLocation = PrayerTimeCalculator.findCity(cityId)

    companion object {
        private const val KEY_CITY_ID = "city_id"
        private const val KEY_ADHAN_ENABLED = "adhan_enabled"
        private const val KEY_DAILY_QUOTE_ENABLED = "daily_quote_enabled"
        private const val KEY_DAILY_QUOTE_HOUR = "daily_quote_hour"
        private const val KEY_DAILY_QUOTE_MINUTE = "daily_quote_minute"
    }
}
