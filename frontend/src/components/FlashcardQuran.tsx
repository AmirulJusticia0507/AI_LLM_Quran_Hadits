"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCw, ChevronLeft, ChevronRight, CheckCircle2, Shuffle } from 'lucide-react';

interface VocabCard {
  arab: string;
  latin: string;
  arti: string;
  kategori: 'Kata Ganti & Sambung' | 'Kata Kerja' | 'Kata Benda' | 'Sifat Allah';
  contoh: string;
}

const VOCAB_CARDS: VocabCard[] = [
  { arab: 'هُوَ', latin: 'Huwa', arti: 'Dia (laki-laki)', kategori: 'Kata Ganti & Sambung', contoh: 'قُلْ هُوَ اللَّهُ أَحَدٌ (QS. Al-Ikhlas: 1)' },
  { arab: 'الَّذِينَ', latin: 'Alladzīna', arti: 'Orang-orang yang', kategori: 'Kata Ganti & Sambung', contoh: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ (QS. Al-Fatihah: 7)' },
  { arab: 'إِنَّ', latin: 'Inna', arti: 'Sesungguhnya', kategori: 'Kata Ganti & Sambung', contoh: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا (QS. Al-Insyirah: 6)' },
  { arab: 'عَلَىٰ', latin: '\'Alā', arti: 'Di atas / Atas', kategori: 'Kata Ganti & Sambung', contoh: 'عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ (QS. Yasin: 4)' },
  { arab: 'فِي', latin: 'Fī', arti: 'Di dalam / Pada', kategori: 'Kata Ganti & Sambung', contoh: 'فِي قُلُوبِهِمْ مَرَضٌ (QS. Al-Baqarah: 10)' },
  { arab: 'مِنْ', latin: 'Min', arti: 'Dari / Sebagian', kategori: 'Kata Ganti & Sambung', contoh: 'مِنَ الْجِنَّةِ وَالنَّاسِ (QS. An-Nas: 6)' },
  { arab: 'هُمْ', latin: 'Hum', arti: 'Mereka (laki-laki)', kategori: 'Kata Ganti & Sambung', contoh: 'أُولَٰئِكَ هُمُ الْمُفْلِحُونَ (QS. Al-Baqarah: 5)' },
  { arab: 'أَنْتُمْ', latin: 'Antum', arti: 'Kalian', kategori: 'Kata Ganti & Sambung', contoh: 'وَأَنْتُمْ تَعْلَمُونَ (QS. Al-Baqarah: 22)' },
  { arab: 'نَحْنُ', latin: 'Nahnu', arti: 'Kami / Kita', kategori: 'Kata Ganti & Sambung', contoh: 'وَنَحْنُ لَهُ مُسْلِمُونَ (QS. Al-Baqarah: 136)' },
  { arab: 'إِلَىٰ', latin: 'Ilā', arti: 'Ke / Kepada', kategori: 'Kata Ganti & Sambung', contoh: 'إِلَىٰ رَبِّكَ يَوْمَئِذٍ الْمُسْتَقَرُّ (QS. Al-Qiyamah: 12)' },
  { arab: 'مَعَ', latin: 'Ma\'a', arti: 'Bersama', kategori: 'Kata Ganti & Sambung', contoh: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ (QS. Al-Baqarah: 153)' },
  { arab: 'بَيْنَ', latin: 'Bayna', arti: 'Di antara', kategori: 'Kata Ganti & Sambung', contoh: 'يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ (QS. Al-Baqarah: 255)' },
  { arab: 'لَكُمْ', latin: 'Lakum', arti: 'Bagi kalian', kategori: 'Kata Ganti & Sambung', contoh: 'لَكُمْ دِينُكُمْ وَلِيَ دِينِ (QS. Al-Kafirun: 6)' },
  { arab: 'ذَٰلِكَ', latin: 'Dzālika', arti: 'Itu (laki-laki)', kategori: 'Kata Ganti & Sambung', contoh: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ (QS. Al-Baqarah: 2)' },
  { arab: 'ثُمَّ', latin: 'Tsumma', arti: 'Kemudian', kategori: 'Kata Ganti & Sambung', contoh: 'ثُمَّ إِلَيْهِ تُرْجَعُونَ (QS. Al-Baqarah: 28)' },
  { arab: 'قَالَ', latin: 'Qāla', arti: 'Dia telah berkata', kategori: 'Kata Kerja', contoh: 'قَالَ إِنِّي عَبْدُ اللَّهِ (QS. Maryam: 30)' },
  { arab: 'آمَنُوا', latin: 'Āmanū', arti: 'Mereka telah beriman', kategori: 'Kata Kerja', contoh: 'يَا أَيُّهَا الَّذِينَ آمَنُوا (QS. Al-Baqarah: 183)' },
  { arab: 'يَعْلَمُ', latin: 'Ya\'lamu', arti: 'Dia mengetahui', kategori: 'Kata Kerja', contoh: 'وَاللَّهُ يَعْلَمُ وَأَنْتُمْ لَا تَعْلَمُونَ (QS. Al-Baqarah: 216)' },
  { arab: 'خَلَقَ', latin: 'Khalaqa', arti: 'Dia telah menciptakan', kategori: 'Kata Kerja', contoh: 'خَلَقَ الْإِنْسَانَ مِنْ عَلَقٍ (QS. Al-Alaq: 2)' },
  { arab: 'أَنْزَلَ', latin: 'Anzala', arti: 'Dia telah menurunkan', kategori: 'Kata Kerja', contoh: 'إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ (QS. Al-Qadr: 1)' },
  { arab: 'يَغْفِرُ', latin: 'Yaghfiru', arti: 'Dia mengampuni', kategori: 'Kata Kerja', contoh: 'إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا (QS. Az-Zumar: 53)' },
  { arab: 'عَمِلُوا', latin: '\'Amilū', arti: 'Mereka telah beramal', kategori: 'Kata Kerja', contoh: 'وَعَمِلُوا الصَّالِحَاتِ (QS. Al-Asr: 3)' },
  { arab: 'رَزَقَ', latin: 'Razaqa', arti: 'Dia memberi rezeki', kategori: 'Kata Kerja', contoh: 'وَمِمَّا رَزَقْنَاهُمْ يُنْفِقُونَ (QS. Al-Baqarah: 3)' },
  { arab: 'هَدَىٰ', latin: 'Hadā', arti: 'Dia memberi petunjuk', kategori: 'Kata Kerja', contoh: 'وَوَجَدَكَ ضَالًّا فَهَدَىٰ (QS. Ad-Dhuha: 7)' },
  { arab: 'أَقِيمُوا', latin: 'Aqīmū', arti: 'Dirikanlah (kalian)', kategori: 'Kata Kerja', contoh: 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ (QS. Al-Baqarah: 43)' },
  { arab: 'تُؤْمِنُونَ', latin: 'Tu\'minūna', arti: 'Kalian beriman', kategori: 'Kata Kerja', contoh: 'تُؤْمِنُونَ بِاللَّهِ وَرَسُولِهِ (QS. As-Saff: 11)' },
  { arab: 'يُرِيدُ', latin: 'Yurīdu', arti: 'Dia menghendaki', kategori: 'Kata Kerja', contoh: 'يُرِيدُ اللَّهُ بِكُمُ الْيُسْرَ (QS. Al-Baqarah: 185)' },
  { arab: 'اذْكُرُوا', latin: 'Udzkurū', arti: 'Ingatlah (kalian)', kategori: 'Kata Kerja', contoh: 'فَاذْكُرُونِي أَذْكُرْكُمْ (QS. Al-Baqarah: 152)' },
  { arab: 'تَوَكَّلْ', latin: 'Tawakkal', arti: 'Bertawakallah', kategori: 'Kata Kerja', contoh: 'وَتَوَكَّلْ عَلَى اللَّهِ (QS. Al-Ahzab: 3)' },
  { arab: 'شَكَرَ', latin: 'Syakara', arti: 'Dia bersyukur', kategori: 'Kata Kerja', contoh: 'لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ (QS. Ibrahim: 7)' },
  { arab: 'رَبّ', latin: 'Rabb', arti: 'Tuhan Pemelihara', kategori: 'Kata Benda', contoh: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ (QS. Al-Fatihah: 2)' },
  { arab: 'سَمَاء', latin: 'Samā\'', arti: 'Langit', kategori: 'Kata Benda', contoh: 'وَالسَّمَاءِ وَالطَّارِقِ (QS. Ath-Thariq: 1)' },
  { arab: 'أَرْض', latin: 'Ardh', arti: 'Bumi', kategori: 'Kata Benda', contoh: 'فِي السَّمَاوَاتِ وَالْأَرْضِ (QS. Al-Baqarah: 255)' },
  { arab: 'قَلْب / قُلُوب', latin: 'Qalb / Qulūb', arti: 'Hati / Hati-hati', kategori: 'Kata Benda', contoh: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ (QS. Ar-Ra\'d: 28)' },
  { arab: 'نُور', latin: 'Nūr', arti: 'Cahaya', kategori: 'Kata Benda', contoh: 'اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ (QS. An-Nur: 35)' },
  { arab: 'صِرَاط', latin: 'Shirāth', arti: 'Jalan', kategori: 'Kata Benda', contoh: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ (QS. Al-Fatihah: 6)' },
  { arab: 'كِتَاب', latin: 'Kitāb', arti: 'Kitab / Catatan', kategori: 'Kata Benda', contoh: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ (QS. Al-Baqarah: 2)' },
  { arab: 'يَوْم', latin: 'Yawm', arti: 'Hari', kategori: 'Kata Benda', contoh: 'مَالِكِ يَوْمِ الدِّينِ (QS. Al-Fatihah: 4)' },
  { arab: 'رَسُول', latin: 'Rasūl', arti: 'Utusan / Rasul', kategori: 'Kata Benda', contoh: 'مُحَمَّدٌ رَسُولُ اللَّهِ (QS. Al-Fath: 29)' },
  { arab: 'نَفْس', latin: 'Nafs', arti: 'Jiwa / Diri', kategori: 'Kata Benda', contoh: 'كُلُّ نَفْسٍ ذَائِقَةُ الْمَوْتِ (QS. Ali Imran: 185)' },
  { arab: 'عِلْم', latin: '\'Ilm', arti: 'Ilmu / Pengetahuan', kategori: 'Kata Benda', contoh: 'وَقُلْ رَبِّ زِدْنِي عِلْمًا (QS. Taha: 114)' },
  { arab: 'رَحْمَة', latin: 'Rahmah', arti: 'Kasih sayang / Rahmat', kategori: 'Kata Benda', contoh: 'وَرَحْمَتِي وَسِعَتْ كُلَّ شَيْءٍ (QS. Al-A\'raf: 156)' },
  { arab: 'جَنَّة', latin: 'Jannah', arti: 'Surga / Taman', kategori: 'Kata Benda', contoh: 'أَنَّ لَهُمْ جَنَّاتٍ تَجْرِي مِنْ تَحْتِهَا الْأَنْهَارُ (QS. Al-Baqarah: 25)' },
  { arab: 'حَقّ', latin: 'Haqq', arti: 'Kebenaran / Hak', kategori: 'Kata Benda', contoh: 'وَقُلْ جَاءَ الْحَقُّ وَزَهَقَ الْبَاطِلُ (QS. Al-Isra: 81)' },
  { arab: 'سَبِيل', latin: 'Sabīl', arti: 'Jalan / Cara', kategori: 'Kata Benda', contoh: 'ادْعُ إِلَىٰ سَبِيلِ رَبِّكَ بِالْحِكْمَةِ (QS. An-Nahl: 125)' },
  { arab: 'الرَّحْمَٰنُ', latin: 'Ar-Rahmān', arti: 'Maha Pengasih', kategori: 'Sifat Allah', contoh: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ (QS. Al-Fatihah: 1)' },
  { arab: 'الْحَكِيمُ', latin: 'Al-Hakīm', arti: 'Maha Bijaksana', kategori: 'Sifat Allah', contoh: 'وَهُوَ الْعَزِيزُ الْحَكِيمُ (QS. Al-Hasyr: 1)' },
  { arab: 'الْعَلِيمُ', latin: 'Al-\'Alīm', arti: 'Maha Mengetahui', kategori: 'Sifat Allah', contoh: 'إِنَّهُ هُوَ السَّمِيعُ الْعَلِيمُ (QS. Al-Anfal: 61)' },
  { arab: 'الْغَفُورُ', latin: 'Al-Ghafūr', arti: 'Maha Pengampun', kategori: 'Sifat Allah', contoh: 'وَهُوَ الْغَفُورُ الرَّحِيمُ (QS. Yunus: 107)' },
  { arab: 'الرَّحِيمُ', latin: 'Ar-Rahīm', arti: 'Maha Penyayang', kategori: 'Sifat Allah', contoh: 'إِنَّ اللَّهَ بِالنَّاسِ لَرَءُوفٌ رَحِيمٌ (QS. Al-Baqarah: 143)' },
  { arab: 'الْعَزِيزُ', latin: 'Al-\'Azīz', arti: 'Maha Perkasa', kategori: 'Sifat Allah', contoh: 'وَكَانَ اللَّهُ عَزِيزًا حَكِيمًا (QS. An-Nisa: 158)' },
  { arab: 'السَّمِيعُ', latin: 'As-Samī\'', arti: 'Maha Mendengar', kategori: 'Sifat Allah', contoh: 'لَيْسَ كَمِثْلِهِ شَيْءٌ وَهُوَ السَّمِيعُ الْبَصِيرُ (QS. Asy-Syura: 11)' },
  { arab: 'الْبَصِيرُ', latin: 'Al-Bashīr', arti: 'Maha Melihat', kategori: 'Sifat Allah', contoh: 'إِنَّ اللَّهَ بَصِيرٌ بِالْعِبَادِ (QS. Ghafir: 44)' },
  { arab: 'الْخَالِقُ', latin: 'Al-Khāliq', arti: 'Maha Pencipta', kategori: 'Sifat Allah', contoh: 'هُوَ اللَّهُ الْخَالِقُ الْبَارِئُ الْمُصَوِّرُ (QS. Al-Hasyr: 24)' },
  { arab: 'الْقَدِيرُ', latin: 'Al-Qadīr', arti: 'Maha Kuasa', kategori: 'Sifat Allah', contoh: 'إِنَّ اللَّهَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ (QS. Al-Baqarah: 20)' },
  { arab: 'الْمَلِكُ', latin: 'Al-Malik', arti: 'Maha Merajai', kategori: 'Sifat Allah', contoh: 'هُوَ اللَّهُ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْمَلِكُ الْقُدُّوسُ (QS. Al-Hasyr: 23)' },
  { arab: 'السَّلَامُ', latin: 'As-Salām', arti: 'Maha Pemberi Kesejahteraan', kategori: 'Sifat Allah', contoh: 'الْمَلِكُ الْقُدُّوسُ السَّلَامُ (QS. Al-Hasyr: 23)' },
  { arab: 'الرَّزَّاقُ', latin: 'Ar-Razzāq', arti: 'Maha Pemberi Rezeki', kategori: 'Sifat Allah', contoh: 'إِنَّ اللَّهَ هُوَ الرَّزَّاقُ ذُو الْقُوَّةِ الْمَتِينُ (QS. Adz-Dzariyat: 58)' },
  { arab: 'التَّوَّابُ', latin: 'At-Tawwāb', arti: 'Maha Penerima Taubat', kategori: 'Sifat Allah', contoh: 'إِنَّهُ هُوَ التَّوَّابُ الرَّحِيمُ (QS. Al-Baqarah: 37)' },
  { arab: 'الْوَكِيلُ', latin: 'Al-Wakīl', arti: 'Maha Pemelihara / Tempat Berserah', kategori: 'Sifat Allah', contoh: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ (QS. Ali Imran: 173)' },
];

export default function FlashcardQuran() {
  const [kategori, setKategori] = useState<string>('Semua');
  const [index, setIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [hafal, setHafal] = useState<Record<string, boolean>>({});

  const categories = ['Semua', 'Kata Ganti & Sambung', 'Kata Kerja', 'Kata Benda', 'Sifat Allah'];
  const filtered = kategori === 'Semua' ? VOCAB_CARDS : VOCAB_CARDS.filter((c) => c.kategori === kategori);
  const current = filtered[index] || filtered[0];

  const handleSelectCategory = (cat: string) => {
    setKategori(cat);
    setIndex(0);
    setFlipped(false);
  };

  const handleNext = () => {
    setFlipped(false);
    setIndex((prev) => (prev + 1) % filtered.length);
  };

  const handlePrev = () => {
    setFlipped(false);
    setIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
  };

  const handleRandom = () => {
    setFlipped(false);
    const nextIdx = Math.floor(Math.random() * filtered.length);
    setIndex(nextIdx);
  };

  const toggleHafal = () => {
    setHafal((prev) => ({ ...prev, [current.arab]: !prev[current.arab] }));
  };

  const totalHafal = Object.values(hafal).filter(Boolean).length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <Link
        href="/belajar"
        className="inline-flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Pusat Belajar
      </Link>

      <header className="rounded-3xl bg-linear-to-br from-emerald-800 to-cyan-950 text-white p-8 space-y-2">
        <p className="text-xs uppercase tracking-widest text-emerald-200">Al-Hikmah • Latihan Kosakata</p>
        <h1 className="text-3xl font-bold">Flashcard Kosakata Al-Qur&apos;an</h1>
        <p className="text-emerald-100 text-sm">
          Hafalkan kosakata kunci yang paling sering berulang dalam Al-Qur&apos;an agar lebih mudah memahami bacaan shalat.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const count = cat === 'Semua' ? VOCAB_CARDS.length : VOCAB_CARDS.filter((c) => c.kategori === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                kategori === cat
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Kartu {index + 1} dari {filtered.length}</span>
        <span>Sudah Hafal: <strong className="text-emerald-600 dark:text-emerald-400">{totalHafal}/{VOCAB_CARDS.length}</strong></span>
      </div>

      <button
        type="button"
        onClick={() => setFlipped(!flipped)}
        className="w-full min-h-[260px] rounded-3xl border-2 border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-8 flex flex-col items-center justify-center text-center shadow-sm hover:border-emerald-400 transition-all cursor-pointer"
      >
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 mb-4">
          {current.kategori}
        </span>

        {!flipped ? (
          <div className="space-y-3">
            <p className="text-5xl font-bold text-slate-900 dark:text-white leading-relaxed" dir="rtl">
              {current.arab}
            </p>
            <p className="text-sm text-slate-400 flex items-center justify-center gap-1.5 pt-2">
              <RotateCw className="w-3.5 h-3.5" />
              Klik kartu untuk melihat arti &amp; contoh ayat
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{current.arti}</p>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Pelafalan: {current.latin}</p>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-400 mb-1">Contoh dalam Al-Qur&apos;an:</p>
              <p className="text-base font-medium text-slate-800 dark:text-slate-200">{current.contoh}</p>
            </div>
          </div>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
          >
            <ChevronLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
          >
            Berikutnya
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRandom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium"
            title="Acak kartu"
          >
            <Shuffle className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={toggleHafal}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            hafal[current.arab]
              ? 'bg-emerald-600 text-white'
              : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {hafal[current.arab] ? 'Sudah Hafal' : 'Tandai Hafal'}
        </button>
      </div>
    </div>
  );
}
