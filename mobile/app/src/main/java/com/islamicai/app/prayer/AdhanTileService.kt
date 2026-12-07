package com.islamicai.app.prayer

import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import java.time.LocalDateTime

class AdhanTileService : TileService() {
    override fun onStartListening() {
        super.onStartListening()
        refreshTile()
    }

    override fun onClick() {
        super.onClick()
        val prefs = PrayerPreferences(this)
        prefs.adhanEnabled = !prefs.adhanEnabled
        AdhanAlarmScheduler.rescheduleAll(this)
        refreshTile()
    }

    private fun refreshTile() {
        val tile = qsTile ?: return
        val prefs = PrayerPreferences(this)
        val next = PrayerTimeCalculator.getNextPrayer(LocalDateTime.now(), prefs.getSelectedCity())

        tile.state = if (prefs.adhanEnabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.label = "Alarm Adzan"
            tile.subtitle = if (prefs.adhanEnabled) {
                "${next.prayer.displayName} ${next.formattedTime}"
            } else {
                "Nonaktif"
            }
        } else {
            tile.label = if (prefs.adhanEnabled) {
                "Adzan: ${next.prayer.displayName} ${next.formattedTime}"
            } else {
                "Adzan: Nonaktif"
            }
        }
        tile.updateTile()
    }
}
