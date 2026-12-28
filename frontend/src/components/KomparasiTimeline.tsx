"use client";

import { useState } from 'react';
import { BookOpen, Clock, FileDown, Languages, Scale } from 'lucide-react';

type TimelineTopic = 'all' | 'nama' | 'dogma';

interface TimelineNode {
  id: string;
  era: string;
  title: string;
  topic: 'nama' | 'dogma';
  badge: string;
  summary: string;
  highlight?: string;
}

const TIMELINE_DATA: TimelineNode[] = [
  {
    id: 'abad-1-yeshua',
    era: 'Abad ke-1 M (±30 M)',
    title: 'Nabi Isa AS (Yeshua) & Dakwah Tauhid Murni',
    topic: 'nama',
    badge: 'Ibrani – Aram',
    summary:
      'Semasa hidup di Galilea & Yudea, beliau dipanggil Yeshua (יֵשׁוּעַ), bentuk ringkas dari Yehoshua. Dalam Injil beliau menegaskan Allah itu Esa (Markus 12:29) dan dirinya diutus Allah (Yohanes 17:3).',
    highlight: 'Huruf maupun bunyi “J” belum ada.',
  },
  {
    id: 'abad-1-2-iesous',
    era: 'Abad ke-1 – ke-2 M',
    title: 'Penulisan Injil Yunani: Yeshua → Iēsous (Ἰησοῦς)',
    topic: 'nama',
    badge: 'Yunani Koine',
    summary:
      'Saat dakwah masuk ke wilayah berbahasa Yunani, nama Yeshua disesuaikan dengan fonetik Yunani (tanpa bunyi “sy” dan dengan akhiran “-s”) menjadi Iēsous. Istilah kehormatan Semitik mulai bergeser maknanya di budaya Helenistik.',
  },
  {
    id: 'abad-2-4-iesus',
    era: 'Abad ke-2 – ke-4 M',
    title: 'Terjemahan Latin (Vetus Latina & Vulgata): Iesus',
    topic: 'nama',
    badge: 'Latin Klasik',
    summary:
      'Naskah Yunani Iēsous diterjemahkan ke bahasa Latin menjadi Iesus (diawali huruf “I”). Sepanjang lebih dari 1.000 tahun Abad Pertengahan, huruf “I” dan “J” belum dipisahkan.',
  },
  {
    id: 'konsili-nicea-325',
    era: '325 M & 381 M',
    title: 'Konsili Nicea & Konstantinopel: Penetapan Trinitas',
    topic: 'dogma',
    badge: 'Sejarah Dogma',
    summary:
      'Di bawah tekanan politik Kaisar Konstantinus, Konsili Nicea (325 M) memenangkan kubu Athanasius atas Uskup Arius dan menetapkan ketuhanan Yesus. Konsili Konstantinopel (381 M) melengkapinya dengan ketuhanan Roh Kudus.',
    highlight: 'Ajaran tauhid Arius dinyatakan sesat dan kitabnya dibakar.',
  },
  {
    id: 'abad-7-quran',
    era: 'Abad ke-7 M (610–632 M)',
    title: 'Turunnya Al-Qur’an: Penegasan ‘Isa Putra Maryam & 114 Surah',
    topic: 'dogma',
    badge: 'Wahyu Terjaga',
    summary:
      'Al-Qur’an diturunkan dalam bahasa Arab, menegaskan Nabi ‘Isa AS (عيسى) adalah hamba dan utusan Allah (QS. Maryam: 30), serta meluruskan penyimpangan Trinitas (QS. Al-Ma’idah: 73). Dibakukan utuh 114 surah sejak generasi sahabat.',
  },
  {
    id: 'trissino-1524',
    era: 'Tahun 1524',
    title: 'Lahirnya Huruf “J” oleh Gian Giorgio Trissino',
    topic: 'nama',
    badge: 'Sejarah Aksara',
    summary:
      'Ahli tata bahasa Italia Gian Giorgio Trissino pertama kali memisahkan secara resmi huruf konsonan “J” dari huruf vokal “I” dalam alfabet Eropa.',
  },
  {
    id: 'trente-1546',
    era: 'Abad ke-16 (1546)',
    title: 'Reformasi Protestan & Konsili Trente: 66 vs 73 Kitab',
    topic: 'dogma',
    badge: 'Kanon Alkitab',
    summary:
      'Martin Luther membuang 7 kitab (Apokrifa) sehingga Alkitab Protestan berjumlah 66 kitab. Sebaliknya, Katolik menetapkan 73 kitab di Konsili Trente (1546), sementara Ortodoks Timur (±78) dan Ethiopia (81) memiliki kanon lebih banyak lagi.',
  },
  {
    id: 'kjv-1611',
    era: 'Tahun 1611',
    title: 'Alkitab King James Version (KJV) Pertama Masih Menulis “Iesus”',
    topic: 'nama',
    badge: 'Bukti Cetakan',
    summary:
      'Meskipun huruf “J” sudah lahir pada 1524, cetakan asli KJV 1611 masih menulis “Iesus” (misalnya pada Lukas 4:1: “And Iesus being full of the holy Ghost...”).',
  },
  {
    id: 'kjv-1629-1769',
    era: '1629 – 1769',
    title: 'Revisi KJV Cambridge & Blayney: Pembakuan Ejaan “Jesus”',
    topic: 'nama',
    badge: 'Bahasa Inggris',
    summary:
      'Revisi KJV Cambridge (1629 & 1638) mulai mengganti huruf depan konsonan “I” dengan “J”, dan revisi standar oleh Benjamin Blayney tahun 1769 membakukan ejaan “Jesus” hingga kini.',
  },
  {
    id: 'modern-indonesia',
    era: 'Era Modern – Sekarang',
    title: 'Indonesia: “Yesus” (Serapan Belanda) & Al-Qur’an Tetap 114 Surah',
    topic: 'nama',
    badge: 'Kontemporer',
    summary:
      'Kata “Yesus” di Indonesia diserap dari bahasa Belanda “Jezus” (huruf J dibaca Y). Di sisi lain, Al-Qur’an di seluruh dunia tetap tunggal 114 surah, 30 juz, 6.236 ayat tanpa perbedaan versi antar-mazhab.',
  },
];

export default function KomparasiTimeline() {
  const [filter, setFilter] = useState<TimelineTopic>('all');

  const items = TIMELINE_DATA.filter((item) => filter === 'all' || item.topic === filter);

  return (
    <section className="max-w-4xl mx-auto px-4 pt-6 space-y-5">
      {/* PDF Banner */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
            Dokumen PDF: Asal-Usul Nama Yeshua, Iēsous, Iesus, Jesus, hingga Yesus
          </p>
          <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
            Dilengkapi garis bawah berwarna (highlight) dan rujukan manuskrip abad ke-1 hingga era modern.
          </p>
        </div>
        <a
          href="/docs/asal-usul-nama-yesus-jesus.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 transition-colors"
        >
          <FileDown className="w-4 h-4" />
          Buka / Unduh PDF
        </a>
      </div>

      {/* Interactive Timeline Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Kronologi Runtut Abad ke-1 M – Sekarang
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              Timeline Sejarah Nama, Dogma, &amp; Kanon Kitab
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Semua ({TIMELINE_DATA.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('nama')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filter === 'nama'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              Evolusi Nama
            </button>
            <button
              type="button"
              onClick={() => setFilter('dogma')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filter === 'dogma'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Dogma &amp; Kanon
            </button>
          </div>
        </div>

        {/* Vertical Timeline */}
        <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-200 dark:before:bg-emerald-800/80">
          {items.map((node) => {
            const isNama = node.topic === 'nama';
            return (
              <div key={node.id} className="relative">
                <span
                  className={`absolute -left-5 sm:-left-6.5 top-1.5 w-3.5 h-3.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                    isNama ? 'bg-sky-500' : 'bg-amber-500'
                  }`}
                />

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-1.5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {node.era}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        isNama
                          ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300'
                          : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {node.badge}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {node.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {node.summary}
                  </p>

                  {node.highlight && (
                    <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 pt-0.5">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>{node.highlight}</span>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
