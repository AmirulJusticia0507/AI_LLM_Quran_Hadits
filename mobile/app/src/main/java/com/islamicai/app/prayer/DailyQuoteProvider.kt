package com.islamicai.app.prayer

import java.time.LocalDate

data class DailyQuote(
    val source: String,
    val text: String,
    val targetTab: String // "quran" or "hadith"
)

object DailyQuoteProvider {
    val quotes = listOf(
        DailyQuote(
            source = "QS. Al-Insyirah: 5–6",
            text = "Karena sesungguhnya sesudah kesulitan itu ada kemudahan, sesungguhnya sesudah kesulitan itu ada kemudahan.",
            targetTab = "quran"
        ),
        DailyQuote(
            source = "HR. Bukhari & Muslim",
            text = "Rasulullah SAW bersabda: \"Sesungguhnya setiap amal perbuatan tergantung pada niatnya, dan setiap orang akan mendapatkan sesuai dengan apa yang ia niatkan.\"",
            targetTab = "hadith"
        ),
        DailyQuote(
            source = "QS. Ar-Ra'd: 28",
            text = "Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.",
            targetTab = "quran"
        ),
        DailyQuote(
            source = "HR. Tirmidzi",
            text = "Rasulullah SAW bersabda: \"Di antara kebaikan Islam seseorang adalah meninggalkan hal yang tidak bermanfaat baginya.\"",
            targetTab = "hadith"
        ),
        DailyQuote(
            source = "QS. Al-Baqarah: 286",
            text = "Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.",
            targetTab = "quran"
        ),
        DailyQuote(
            source = "HR. Muslim",
            text = "Rasulullah SAW bersabda: \"Barangsiapa menempuh jalan untuk mencari ilmu, maka Allah akan mudahkan baginya jalan menuju surga.\"",
            targetTab = "hadith"
        ),
        DailyQuote(
            source = "QS. Ibrahim: 7",
            text = "Sesungguhnya jika kamu bersyukur, pasti Kami akan menambah (nikmat) kepadamu.",
            targetTab = "quran"
        ),
        DailyQuote(
            source = "HR. Bukhari",
            text = "Rasulullah SAW bersabda: \"Sebaik-baik kalian adalah yang mempelajari Al-Qur'an dan mengajarkannya.\"",
            targetTab = "hadith"
        ),
        DailyQuote(
            source = "QS. Al-Hujurat: 13",
            text = "Sesungguhnya orang yang paling mulia di antara kamu di sisi Allah ialah orang yang paling bertakwa di antara kamu.",
            targetTab = "quran"
        ),
        DailyQuote(
            source = "HR. Ahmad & Thabrani",
            text = "Rasulullah SAW bersabda: \"Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya.\"",
            targetTab = "hadith"
        )
    )

    fun getQuoteForDate(date: LocalDate = LocalDate.now()): DailyQuote {
        val index = Math.floorMod(date.dayOfYear - 1, quotes.size)
        return quotes[index]
    }
}
