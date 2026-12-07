package com.islamicai.app.ui.screens

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.islamicai.app.prayer.*
import com.islamicai.app.ui.theme.*
import kotlinx.coroutines.delay
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime

@Composable
fun PrayerScreen() {
    val context = LocalContext.current
    val prefs = remember { PrayerPreferences(context) }

    var selectedCity by remember { mutableStateOf(prefs.getSelectedCity()) }
    var adhanEnabled by remember { mutableStateOf(prefs.adhanEnabled) }
    var dailyQuoteEnabled by remember { mutableStateOf(prefs.dailyQuoteEnabled) }
    var dailyHour by remember { mutableIntStateOf(prefs.dailyQuoteHour) }
    var dailyMinute by remember { mutableIntStateOf(prefs.dailyQuoteMinute) }
    var prayerToggles by remember {
        mutableStateOf(PrayerName.entries.associateWith { prefs.isPrayerEnabled(it) })
    }
    var showCityDialog by remember { mutableStateOf(false) }
    var now by remember { mutableStateOf(LocalDateTime.now()) }

    var hasNotifPermission by remember {
        mutableStateOf(
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
        )
    }
    var canExactAlarm by remember {
        mutableStateOf(AdhanAlarmScheduler.canScheduleExactAlarms(context))
    }

    val notifLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasNotifPermission = granted
    }

    LaunchedEffect(Unit) {
        while (true) {
            now = LocalDateTime.now()
            canExactAlarm = AdhanAlarmScheduler.canScheduleExactAlarms(context)
            delay(30_000L)
        }
    }

    val todayEntries = remember(now.toLocalDate(), selectedCity) {
        PrayerTimeCalculator.calculateForDate(now.toLocalDate(), selectedCity)
    }
    val nextPrayer = remember(now, selectedCity) {
        PrayerTimeCalculator.getNextPrayer(now, selectedCity)
    }
    val remaining = remember(now, nextPrayer) {
        val diff = Duration.between(now, nextPrayer.dateTime).coerceAtLeast(Duration.ZERO)
        val hours = diff.toHours()
        val minutes = diff.toMinutes() % 60
        if (hours > 0) "${hours}j ${minutes}m lagi" else "${minutes} menit lagi"
    }
    val todayQuote = remember(now.toLocalDate()) {
        DailyQuoteProvider.getQuoteForDate(LocalDate.now())
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Gray100)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Next Prayer Card
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Green800),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { showCityDialog = true }
                            .padding(vertical = 4.dp, horizontal = 6.dp)
                    ) {
                        Icon(
                            Icons.Default.LocationOn,
                            contentDescription = null,
                            tint = Green100,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = "${selectedCity.name} (Ubah)",
                            color = Green100,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium
                        )
                    }
                    Text(
                        text = remaining,
                        color = Green100,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Spacer(Modifier.height(8.dp))
                Text(
                    text = "Sholat Berikutnya",
                    color = Green100,
                    fontSize = 12.sp
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom
                ) {
                    Text(
                        text = nextPrayer.prayer.displayName,
                        color = White,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = nextPrayer.formattedTime,
                        color = White,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // Permission Reminders
        if (!hasNotifPermission || !canExactAlarm) {
            Card(
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = Green50),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "Izin Diperlukan Agar Alarm Berjalan Saat App Tertutup",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = Green800
                    )
                    if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        Button(
                            onClick = { notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) },
                            colors = ButtonDefaults.buttonColors(containerColor = Green600),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Izinkan Notifikasi", fontSize = 13.sp)
                        }
                    }
                    if (!canExactAlarm && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        Button(
                            onClick = {
                                val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                                    data = Uri.parse("package:${context.packageName}")
                                }
                                context.startActivity(intent)
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = Green600),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Izinkan Alarm Tepat Waktu", fontSize = 13.sp)
                        }
                    }
                }
            }
        }

        // Adhan Alarm Card
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = White),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Alarm Adzan Tepat Waktu",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            color = Gray800
                        )
                        Text(
                            text = "Aktif otomatis walau aplikasi ditutup",
                            fontSize = 12.sp,
                            color = Gray500
                        )
                    }
                    Switch(
                        checked = adhanEnabled,
                        onCheckedChange = { enabled ->
                            adhanEnabled = enabled
                            prefs.adhanEnabled = enabled
                            AdhanAlarmScheduler.rescheduleAll(context)
                        },
                        colors = SwitchDefaults.colors(checkedTrackColor = Green500)
                    )
                }

                HorizontalDivider(modifier = Modifier.padding(vertical = 10.dp), color = Gray200)

                todayEntries.forEach { entry ->
                    val isNext = entry.prayer == nextPrayer.prayer &&
                        nextPrayer.dateTime.toLocalDate() == now.toLocalDate()
                    val enabled = prayerToggles[entry.prayer] ?: true
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = entry.prayer.displayName,
                                fontWeight = if (isNext) FontWeight.Bold else FontWeight.Medium,
                                fontSize = 15.sp,
                                color = if (isNext) Green700 else Gray800,
                                modifier = Modifier.width(88.dp)
                            )
                            Text(
                                text = entry.formatted,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 15.sp,
                                color = if (isNext) Green600 else Gray700
                            )
                        }
                        Switch(
                            checked = enabled && adhanEnabled,
                            enabled = adhanEnabled,
                            onCheckedChange = { checked ->
                                prefs.setPrayerEnabled(entry.prayer, checked)
                                prayerToggles = prayerToggles + (entry.prayer to checked)
                                AdhanAlarmScheduler.rescheduleAll(context)
                            },
                            colors = SwitchDefaults.colors(checkedTrackColor = Green500)
                        )
                    }
                }

                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = {
                            val svc = Intent(context, AdhanService::class.java).apply {
                                putExtra(AdhanAlarmScheduler.EXTRA_PRAYER_NAME, nextPrayer.prayer.displayName)
                                putExtra(AdhanAlarmScheduler.EXTRA_PRAYER_TIME, nextPrayer.formattedTime)
                            }
                            ContextCompat.startForegroundService(context, svc)
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Tes Alarm", fontSize = 12.sp)
                    }
                    OutlinedButton(
                        onClick = {
                            val svc = Intent(context, AdhanService::class.java).apply {
                                action = AdhanService.ACTION_STOP_ADHAN
                            }
                            context.startService(svc)
                        },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Matikan", fontSize = 12.sp, color = Red500)
                    }
                }
            }
        }

        // Daily Verse / Hadith Notification Card
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = White),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Notifikasi Ayat / Hadits Harian",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            color = Gray800
                        )
                        Text(
                            text = String.format("Terjadwal setiap %02d:%02d", dailyHour, dailyMinute),
                            fontSize = 12.sp,
                            color = Gray500
                        )
                    }
                    Switch(
                        checked = dailyQuoteEnabled,
                        onCheckedChange = { enabled ->
                            dailyQuoteEnabled = enabled
                            prefs.dailyQuoteEnabled = enabled
                            AdhanAlarmScheduler.scheduleDailyQuote(context)
                        },
                        colors = SwitchDefaults.colors(checkedTrackColor = Green500)
                    )
                }

                // Preset reminder times
                val presets = listOf(5 to 0, 6 to 30, 12 to 30, 18 to 30, 20 to 0)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    presets.forEach { (h, m) ->
                        val selected = dailyHour == h && dailyMinute == m
                        FilterChip(
                            selected = selected,
                            onClick = {
                                dailyHour = h
                                dailyMinute = m
                                prefs.dailyQuoteHour = h
                                prefs.dailyQuoteMinute = m
                                AdhanAlarmScheduler.scheduleDailyQuote(context)
                            },
                            label = { Text(String.format("%02d:%02d", h, m), fontSize = 11.sp) }
                        )
                    }
                }

                Surface(
                    color = Green50,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = "Kutipan Hari Ini • ${todayQuote.source}",
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp,
                            color = Green800
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = todayQuote.text,
                            fontSize = 13.sp,
                            color = Gray700
                        )
                    }
                }

                OutlinedButton(
                    onClick = { DailyQuoteReceiver.showDailyQuoteNotification(context) },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.Notifications, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Tes Notifikasi Ayat/Hadits", fontSize = 12.sp)
                }
            }
        }
    }

    if (showCityDialog) {
        AlertDialog(
            onDismissRequest = { showCityDialog = false },
            title = { Text("Pilih Kota Jadwal Sholat") },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                    PrayerTimeCalculator.presetCities.forEach { city ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    selectedCity = city
                                    prefs.cityId = city.id
                                    AdhanAlarmScheduler.rescheduleAll(context)
                                    showCityDialog = false
                                }
                                .padding(vertical = 10.dp, horizontal = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(
                                selected = city.id == selectedCity.id,
                                onClick = null
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(city.name, fontSize = 15.sp)
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showCityDialog = false }) {
                    Text("Tutup")
                }
            }
        )
    }
}
