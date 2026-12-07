package com.islamicai.app.prayer

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import kotlin.math.*

enum class PrayerName(val displayName: String, val requestCode: Int) {
    SUBUH("Subuh", 101),
    DZUHUR("Dzuhur", 102),
    ASHAR("Ashar", 103),
    MAGHRIB("Maghrib", 104),
    ISYA("Isya", 105)
}

data class CityLocation(
    val id: String,
    val name: String,
    val latitude: Double,
    val longitude: Double,
    val timezoneOffsetHours: Double
)

data class PrayerTimeEntry(
    val prayer: PrayerName,
    val time: LocalTime,
    val formatted: String
)

data class NextPrayerInfo(
    val prayer: PrayerName,
    val dateTime: LocalDateTime,
    val formattedTime: String
)

object PrayerTimeCalculator {
    private val timeFormatter = DateTimeFormatter.ofPattern("HH:mm")

    val presetCities = listOf(
        CityLocation("jakarta", "Jakarta", -6.2088, 106.8456, 7.0),
        CityLocation("bandung", "Bandung", -6.9175, 107.6191, 7.0),
        CityLocation("surabaya", "Surabaya", -7.2575, 112.7521, 7.0),
        CityLocation("yogyakarta", "Yogyakarta", -7.7956, 110.3695, 7.0),
        CityLocation("semarang", "Semarang", -6.9667, 110.4167, 7.0),
        CityLocation("medan", "Medan", 3.5952, 98.6722, 7.0),
        CityLocation("palembang", "Palembang", -2.9761, 104.7754, 7.0),
        CityLocation("aceh", "Banda Aceh", 5.5483, 95.3238, 7.0),
        CityLocation("denpasar", "Denpasar", -8.6705, 115.2126, 8.0),
        CityLocation("makassar", "Makassar", -5.1477, 119.4327, 8.0),
        CityLocation("jayapura", "Jayapura", -2.5916, 140.6690, 9.0),
        CityLocation("makkah", "Makkah", 21.3891, 39.8579, 3.0),
        CityLocation("madinah", "Madinah", 24.5247, 39.5692, 3.0)
    )

    fun findCity(id: String?): CityLocation {
        return presetCities.firstOrNull { it.id == id } ?: presetCities.first()
    }

    /**
     * Computes 5 daily prayer times using astronomical solar position formulas
     * with Kemenag RI angles (Fajr 20 deg, Isha 18 deg, Shafi'i Asr shadow 1x) + 2 min ihtiyat.
     */
    fun calculateForDate(date: LocalDate, city: CityLocation): List<PrayerTimeEntry> {
        val jd = julianDate(date.year, date.monthValue, date.dayOfMonth) - city.longitude / 360.0
        val (declination, eqTime) = sunPosition(jd)

        val noon = 12.0 + city.timezoneOffsetHours - city.longitude / 15.0 - eqTime
        val fajr = noon - hourAngle(20.0, city.latitude, declination)
        val asr = noon + asrHourAngle(1.0, city.latitude, declination)
        val maghrib = noon + hourAngle(0.8333, city.latitude, declination)
        val isha = noon + hourAngle(18.0, city.latitude, declination)

        val ihtiyatMinutes = 2.0 / 60.0
        return listOf(
            PrayerName.SUBUH to toLocalTime(fajr + ihtiyatMinutes),
            PrayerName.DZUHUR to toLocalTime(noon + ihtiyatMinutes),
            PrayerName.ASHAR to toLocalTime(asr + ihtiyatMinutes),
            PrayerName.MAGHRIB to toLocalTime(maghrib + ihtiyatMinutes),
            PrayerName.ISYA to toLocalTime(isha + ihtiyatMinutes)
        ).map { (name, time) ->
            PrayerTimeEntry(name, time, time.format(timeFormatter))
        }
    }

    fun getNextPrayer(now: LocalDateTime, city: CityLocation): NextPrayerInfo {
        val today = now.toLocalDate()
        val todayList = calculateForDate(today, city)
        val upcomingToday = todayList.firstOrNull { it.time.isAfter(now.toLocalTime()) }
        if (upcomingToday != null) {
            return NextPrayerInfo(
                prayer = upcomingToday.prayer,
                dateTime = LocalDateTime.of(today, upcomingToday.time),
                formattedTime = upcomingToday.formatted
            )
        }
        val tomorrow = today.plusDays(1)
        val tomorrowFirst = calculateForDate(tomorrow, city).first()
        return NextPrayerInfo(
            prayer = tomorrowFirst.prayer,
            dateTime = LocalDateTime.of(tomorrow, tomorrowFirst.time),
            formattedTime = tomorrowFirst.formatted
        )
    }

    private fun julianDate(year: Int, month: Int, day: Int): Double {
        var y = year
        var m = month
        if (m <= 2) {
            y -= 1
            m += 12
        }
        val a = floor(y / 100.0)
        val b = 2.0 - a + floor(a / 4.0)
        return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + day + b - 1524.5
    }

    private fun sunPosition(jd: Double): Pair<Double, Double> {
        val d = jd - 2451545.0
        val g = fixAngle(357.529 + 0.98560028 * d)
        val q = fixAngle(280.459 + 0.98564736 * d)
        val l = fixAngle(q + 1.915 * sinDeg(g) + 0.020 * sinDeg(2 * g))
        val e = 23.439 - 0.00000036 * d
        val ra = atan2Deg(cosDeg(e) * sinDeg(l), cosDeg(l)) / 15.0
        val eqTime = q / 15.0 - fixHour(ra)
        val decl = asinDeg(sinDeg(e) * sinDeg(l))
        return decl to eqTime
    }

    private fun hourAngle(angle: Double, lat: Double, decl: Double): Double {
        val cosH = (-sinDeg(angle) - sinDeg(lat) * sinDeg(decl)) / (cosDeg(lat) * cosDeg(decl))
        return acosDeg(cosH.coerceIn(-1.0, 1.0)) / 15.0
    }

    private fun asrHourAngle(factor: Double, lat: Double, decl: Double): Double {
        val angle = -acotDeg(factor + tanDeg(abs(lat - decl)))
        val cosH = (sinDeg(angle) - sinDeg(lat) * sinDeg(decl)) / (cosDeg(lat) * cosDeg(decl))
        return acosDeg(cosH.coerceIn(-1.0, 1.0)) / 15.0
    }

    private fun toLocalTime(hours: Double): LocalTime {
        val normalized = fixHour(hours)
        val totalMinutes = (normalized * 60.0).roundToInt().coerceIn(0, 23 * 60 + 59)
        return LocalTime.of(totalMinutes / 60, totalMinutes % 60)
    }

    private fun fixAngle(a: Double): Double = a - 360.0 * floor(a / 360.0)
    private fun fixHour(a: Double): Double = a - 24.0 * floor(a / 24.0)
    private fun sinDeg(d: Double): Double = sin(Math.toRadians(d))
    private fun cosDeg(d: Double): Double = cos(Math.toRadians(d))
    private fun tanDeg(d: Double): Double = tan(Math.toRadians(d))
    private fun asinDeg(x: Double): Double = Math.toDegrees(asin(x))
    private fun acosDeg(x: Double): Double = Math.toDegrees(acos(x))
    private fun atan2Deg(y: Double, x: Double): Double = Math.toDegrees(atan2(y, x))
    private fun acotDeg(x: Double): Double = Math.toDegrees(atan(1.0 / x))
}
