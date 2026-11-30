export interface IqroItem {
  arabic: string;
  latin: string;
  note?: string;
}

export interface IqroLesson {
  id: string;
  title: string;
  titleEn: string;
  tip: string;
  tipEn: string;
  items: IqroItem[];
}

export interface IqroVolume {
  volume: number;
  title: string;
  titleEn: string;
  level: string;
  levelEn: string;
  description: string;
  descriptionEn: string;
  focusPoints: string[];
  focusPointsEn: string[];
  lessons: IqroLesson[];
}

export const IQRO_VOLUMES: IqroVolume[] = [
  {
    volume: 1,
    title: "Iqro 1 — Huruf Tunggal & Fathah",
    titleEn: "Iqro 1 — Single Letters & Fathah",
    level: "Pemula",
    levelEn: "Beginner",
    description: "Pengenalan huruf hijaiyah tunggal berharakat Fathah (bunyi 'a') secara bertahap dengan bacaan pendek dan tegas.",
    descriptionEn: "Introduction to single hijaiyah letters with Fathah ('a' vowel), pronounced short and crisp.",
    focusPoints: [
      "Baca dengan pendek (1 harakat), tidak dipanjangkan.",
      "Pastikan makhraj huruf jelas, terutama perbedaan huruf tipis dan tebal.",
      "Latih membedakan huruf yang bentuknya mirip (ب ت ث, ج ح خ, د ذ, ر ز)."
    ],
    focusPointsEn: [
      "Pronounce short (1 count), do not elongate.",
      "Keep articulation clear, distinguishing light and heavy letters.",
      "Practice distinguishing similar-looking letters."
    ],
    lessons: [
      {
        id: "iqro1-1",
        title: "Pelajaran 1: Alif, Ba, Ta, Tsa",
        titleEn: "Lesson 1: Alif, Ba, Ta, Tsa",
        tip: "Ucapkan pendek dan jelas. Huruf ث (Tsa) ujung lidah menyentuh ujung gigi seri atas.",
        tipEn: "Pronounce short and clear. For ث (Tsa), touch the tip of your tongue to the upper front teeth.",
        items: [
          { arabic: "اَ بَ", latin: "a - ba" },
          { arabic: "بَ تَ", latin: "ba - ta" },
          { arabic: "تَ ثَ", latin: "ta - tsa" },
          { arabic: "اَ بَ تَ", latin: "a - ba - ta" },
          { arabic: "بَ تَ ثَ", latin: "ba - ta - tsa" },
          { arabic: "ثَ بَ تَ", latin: "tsa - ba - ta" }
        ]
      },
      {
        id: "iqro1-2",
        title: "Pelajaran 2: Jim, Ha, Kha, Dal, Dzal",
        titleEn: "Lesson 2: Jim, Ha, Kha, Dal, Dzal",
        tip: "ح (Ha) keluar dari tengah tenggorokan bersih; خ (Kha) bergetar halus di tenggorokan atas.",
        tipEn: "ح (Ha) comes cleanly from the middle throat; خ (Kha) has a light friction in the upper throat.",
        items: [
          { arabic: "جَ حَ خَ", latin: "ja - ha - kha" },
          { arabic: "حَ خَ دَ", latin: "ha - kha - da" },
          { arabic: "دَ ذَ رَ", latin: "da - dza - ra" },
          { arabic: "جَ دَ ذَ", latin: "ja - da - dza" },
          { arabic: "خَ دَ جَ", latin: "kha - da - ja" },
          { arabic: "ذَ حَ بَ", latin: "dza - ha - ba" }
        ]
      },
      {
        id: "iqro1-3",
        title: "Pelajaran 3: Ra, Za, Sin, Syin, Shad, Dhad",
        titleEn: "Lesson 3: Ra, Za, Sin, Syin, Shad, Dhad",
        tip: "ص (Sha) dan ض (Dha) diucapkan tebal dengan pangkal lidah terangkat.",
        tipEn: "ص (Sha) and ض (Dha) are heavy letters with the back of the tongue raised.",
        items: [
          { arabic: "رَ زَ سَ", latin: "ra - za - sa" },
          { arabic: "سَ شَ صَ", latin: "sa - sya - sha" },
          { arabic: "صَ ضَ طَ", latin: "sha - dha - tha" },
          { arabic: "شَ رَ كَ", latin: "sya - ra - ka" },
          { arabic: "صَ بَ رَ", latin: "sha - ba - ra" },
          { arabic: "ضَ رَ بَ", latin: "dha - ra - ba" }
        ]
      },
      {
        id: "iqro1-4",
        title: "Pelajaran 4: Ain, Ghain, Fa, Qaf, Kaf hingga Ya",
        titleEn: "Lesson 4: Ain, Ghain, Fa, Qaf, Kaf to Ya",
        tip: "Bedakan ع ('A) dari tenggorokan tengah dan اَ (A), serta ق (Qa) tebal dan ك (Ka) tipis.",
        tipEn: "Distinguish ع ('A) from اَ (A), and heavy ق (Qa) from light ك (Ka).",
        items: [
          { arabic: "عَ غَ فَ", latin: "'a - gha - fa" },
          { arabic: "قَ كَ لَ", latin: "qa - ka - la" },
          { arabic: "مَ نَ وَ", latin: "ma - na - wa" },
          { arabic: "هَـ ءَ يَ", latin: "ha - a - ya" },
          { arabic: "غَ فَ رَ", latin: "gha - fa - ra" },
          { arabic: "نَ صَ رَ", latin: "na - sha - ra" }
        ]
      }
    ]
  },
  {
    volume: 2,
    title: "Iqro 2 — Huruf Bersambung & Mad Alif",
    titleEn: "Iqro 2 — Connected Letters & Mad Alif",
    level: "Dasar",
    levelEn: "Elementary",
    description: "Berlatih membaca huruf hijaiyah yang disambung (awal, tengah, akhir) serta membedakan bacaan pendek dan panjang (Mad Thabi'i Alif).",
    descriptionEn: "Practice reading connected letters (initial, medial, final) and distinguishing short vs. 2-count long 'a' vowels.",
    focusPoints: [
      "Perhatikan perubahan bentuk huruf saat berada di awal, tengah, dan akhir kata.",
      "Fathah diikuti Alif mati (ـَا) dibaca panjang 2 harakat (ketukan).",
      "Huruf ا د ذ ر ز و tidak dapat disambung dengan huruf setelahnya."
    ],
    focusPointsEn: [
      "Notice how letter shapes change at the beginning, middle, and end of words.",
      "Fathah followed by silent Alif (ـَا) is elongated for 2 counts.",
      "Letters ا د ذ ر ز و do not connect to the following letter."
    ],
    lessons: [
      {
        id: "iqro2-1",
        title: "Pelajaran 1: Kata Sambung 3 Huruf Fathah",
        titleEn: "Lesson 1: 3-Letter Connected Words (Fathah)",
        tip: "Semua harakat masih Fathah pendek. Baca mengalir tanpa terputus.",
        tipEn: "All vowels are short Fathah. Read smoothly without pausing between letters.",
        items: [
          { arabic: "كَتَبَ", latin: "kataba" },
          { arabic: "فَتَحَ", latin: "fataha" },
          { arabic: "جَعَلَ", latin: "ja'ala" },
          { arabic: "ذَهَبَ", latin: "dzahaba" },
          { arabic: "خَلَقَ", latin: "khalaqa" },
          { arabic: "سَجَدَ", latin: "sajada" }
        ]
      },
      {
        id: "iqro2-2",
        title: "Pelajaran 2: Latihan Kata Sambung Lanjutan",
        titleEn: "Lesson 2: Extended Connected Words",
        tip: "Cermati posisi titik pada huruf ب ت ث ن ي dan bentuk هـ di awal/tengah/akhir.",
        tipEn: "Pay attention to dot placements on ب ت ث ن ي and هـ shapes.",
        items: [
          { arabic: "بَعَثَ", latin: "ba'atsa" },
          { arabic: "نَظَرَ", latin: "nazhara" },
          { arabic: "شَكَرَ", latin: "syakara" },
          { arabic: "غَسَقَ", latin: "ghasaqa" },
          { arabic: "وَقَبَ", latin: "waqaba" },
          { arabic: "حَسَدَ", latin: "hasada" }
        ]
      },
      {
        id: "iqro2-3",
        title: "Pelajaran 3: Panjang 2 Harakat (Mad Alif)",
        titleEn: "Lesson 3: 2-Count Elongation (Mad Alif)",
        tip: "Bedakan bacaan pendek dan panjang 2 harakat pada huruf yang diikuti Alif.",
        tipEn: "Contrast short vowels with 2-count elongated vowels followed by Alif.",
        items: [
          { arabic: "بَا تَا ثَا", latin: "baa - taa - tsaa", note: "Panjang 2 harakat" },
          { arabic: "قَالَ", latin: "qaala", note: "qa panjang, la pendek" },
          { arabic: "كَانَ", latin: "kaana" },
          { arabic: "جَاءَ", latin: "jaa-a" },
          { arabic: "خَافَ", latin: "khaafa" },
          { arabic: "صَادَ", latin: "shaada" }
        ]
      },
      {
        id: "iqro2-4",
        title: "Pelajaran 4: Kombinasi Pendek & Panjang",
        titleEn: "Lesson 4: Short & Long Combinations",
        tip: "Jaga konsistensi ketukan: pendek 1 ketuk, panjang 2 ketuk.",
        tipEn: "Keep timing consistent: 1 count for short, 2 counts for long.",
        items: [
          { arabic: "كِتَابَ", latin: "kitaaba", note: "Latihan alif tengah" },
          { arabic: "سَمَاوَاتَ", latin: "samaawaata" },
          { arabic: "مَالِكَ", latin: "maalika" },
          { arabic: "عَبَادَ", latin: "'abaada" },
          { arabic: "وَمَا كَانَ", latin: "wamaa kaana" },
          { arabic: "فَقَالَ", latin: "faqaala" }
        ]
      }
    ]
  },
  {
    volume: 3,
    title: "Iqro 3 — Kasrah, Dhammah & Mad Ya/Wau",
    titleEn: "Iqro 3 — Kasrah, Dhammah & Mad Ya/Wau",
    level: "Menengah Awal",
    levelEn: "Pre-Intermediate",
    description: "Mengenal harakat Kasrah (bunyi 'i'), Dhammah (bunyi 'u'), serta bacaan panjang 2 harakat dengan Ya sukun dan Wau sukun.",
    descriptionEn: "Learn Kasrah ('i'), Dhammah ('u'), and 2-count elongations using silent Ya and silent Wau.",
    focusPoints: [
      "Kasrah (ـِ) berbunyi 'i' jelas tanpa condong ke 'e'.",
      "Dhammah (ـُ) berbunyi 'u' jelas dengan bibir membulat, bukan 'o'.",
      "Kasrah + يْ dibaca panjang 'ii' (2 harakat); Dhammah + وْ dibaca panjang 'uu' (2 harakat)."
    ],
    focusPointsEn: [
      "Kasrah (ـِ) sounds like a clean 'i' (as in 'see').",
      "Dhammah (ـُ) sounds like a clean 'u' with rounded lips.",
      "Kasrah + يْ = long 'ii'; Dhammah + وْ = long 'uu' (2 counts)."
    ],
    lessons: [
      {
        id: "iqro3-1",
        title: "Pelajaran 1: Harakat Kasrah (i)",
        titleEn: "Lesson 1: Kasrah Vowel (i)",
        tip: "Turunkan rahang sedikit saat membaca Kasrah agar bunyi 'i' terdengar jernih.",
        tipEn: "Lower the jaw slightly on Kasrah for a crisp 'i' sound.",
        items: [
          { arabic: "بِ تِ ثِ", latin: "bi - ti - tsi" },
          { arabic: "عَلِمَ", latin: "'alima" },
          { arabic: "سَمِعَ", latin: "sami'a" },
          { arabic: "شَهِدَ", latin: "syahida" },
          { arabic: "رَحِمَ", latin: "rahima" },
          { arabic: "حَفِظَ", latin: "hafizha" }
        ]
      },
      {
        id: "iqro3-2",
        title: "Pelajaran 2: Harakat Dhammah (u)",
        titleEn: "Lesson 2: Dhammah Vowel (u)",
        tip: "Moncongkan kedua bibir saat Dhammah, lalu kembalikan ke posisi normal pada Fathah/Kasrah.",
        tipEn: "Round both lips for Dhammah, then relax for Fathah/Kasrah.",
        items: [
          { arabic: "بُ تُ ثُ", latin: "bu - tu - tsu" },
          { arabic: "كُتِبَ", latin: "kutiba" },
          { arabic: "خُلِقَ", latin: "khuliqa" },
          { arabic: "رُسُلُ", latin: "rusulu" },
          { arabic: "قُرِئَ", latin: "quri-a" },
          { arabic: "ذُكِرَ", latin: "dzukira" }
        ]
      },
      {
        id: "iqro3-3",
        title: "Pelajaran 3: Mad Thabi'i Kasrah (Ya Sukun)",
        titleEn: "Lesson 3: Long 'ii' (Kasrah + Ya Sukun)",
        tip: "Kasrah bertemu Ya sukun (ـِيْ) dibaca panjang 2 harakat.",
        tipEn: "Kasrah followed by silent Ya (ـِيْ) is held for 2 counts.",
        items: [
          { arabic: "بِيْ تِيْ ثِيْ", latin: "bii - tii - tsii" },
          { arabic: "قِيْلَ", latin: "qiila" },
          { arabic: "فِيْهِ", latin: "fiihi" },
          { arabic: "كَرِيْمُ", latin: "kariimu" },
          { arabic: "عَلِيْمُ", latin: "'aliimu" },
          { arabic: "بَصِيْرُ", latin: "bashiiru" }
        ]
      },
      {
        id: "iqro3-4",
        title: "Pelajaran 4: Mad Thabi'i Dhammah (Wau Sukun)",
        titleEn: "Lesson 4: Long 'uu' (Dhammah + Wau Sukun)",
        tip: "Dhammah bertemu Wau sukun (ـُوْ) dibaca panjang 2 harakat.",
        tipEn: "Dhammah followed by silent Wau (ـُوْ) is held for 2 counts.",
        items: [
          { arabic: "بُوْ تُوْ ثُوْ", latin: "buu - tuu - tsuu" },
          { arabic: "يَقُوْلُ", latin: "yaquulu" },
          { arabic: "رَسُوْلُ", latin: "rasuulu" },
          { arabic: "غَفُوْرُ", latin: "ghafuuru" },
          { arabic: "يُؤْمِنُوْنَ", latin: "yu'minuuna" },
          { arabic: "مُسْلِمُوْنَ", latin: "muslimuuna" }
        ]
      }
    ]
  },
  {
    volume: 4,
    title: "Iqro 4 — Tanwin, Sukun & Qalqalah",
    titleEn: "Iqro 4 — Tanwin, Sukun & Qalqalah",
    level: "Menengah",
    levelEn: "Intermediate",
    description: "Mempelajari bacaan Tanwin (an, in, un), huruf Sukun (mati), serta pantulan Qalqalah pada huruf ق ط ب ج د.",
    descriptionEn: "Master Tanwin (-an, -in, -un), Sukun (vowelless consonants), and Qalqalah echoing on ق ط ب ج د.",
    focusPoints: [
      "Tanwin: Fathatain (ـً) = 'an', Kasratain (ـٍ) = 'in', Dhammatain (ـٌ) = 'un'.",
      "Sukun (ـْ) mematikan huruf tanpa menambah bunyi vokal.",
      "Huruf Qalqalah (ق ط ب ج د) yang berharakat sukun dipantulkan dengan jelas."
    ],
    focusPointsEn: [
      "Tanwin: Fathatain (-an), Kasratain (-in), Dhammatain (-un).",
      "Sukun (ـْ) silences the vowel on a consonant.",
      "Qalqalah letters (ق ط ب ج د) with sukun bounce with a light echo."
    ],
    lessons: [
      {
        id: "iqro4-1",
        title: "Pelajaran 1: Tanwin (an, in, un)",
        titleEn: "Lesson 1: Tanwin (-an, -in, -un)",
        tip: "Fathatain hampir selalu diikuti Alif (kecuali Ta Marbutah ةً dan Hamzah ءً).",
        tipEn: "Fathatain is usually accompanied by a silent Alif (except on ةً or ءً).",
        items: [
          { arabic: "بًا بٍ بٌ", latin: "ban - bin - bun" },
          { arabic: "عَلِيْمًا", latin: "'aliiman" },
          { arabic: "حَكِيْمٍ", latin: "hakiimin" },
          { arabic: "غَفُوْرٌ رَحِيْمٌ", latin: "ghafuurun rahiimun" },
          { arabic: "سَمِيْعٌ عَلِيْمٌ", latin: "samii'un 'aliimun" },
          { arabic: "جَنَّةً", latin: "jannatan" }
        ]
      },
      {
        id: "iqro4-2",
        title: "Pelajaran 2: Huruf Sukun (Mati)",
        titleEn: "Lesson 2: Sukun (Silent Vowel)",
        tip: "Jangan memantulkan huruf selain Qalqalah (seperti مْ نْ لْ سْ).",
        tipEn: "Do not add an echo to non-Qalqalah letters like مْ نْ لْ سْ.",
        items: [
          { arabic: "أَمْ هُمْ", latin: "am - hum" },
          { arabic: "مِنْ كُلِّ", latin: "min kulli" },
          { arabic: "أَلَمْ نَشْرَحْ", latin: "alam nasyrah" },
          { arabic: "يَعْلَمُوْنَ", latin: "ya'lamuuna" },
          { arabic: "اَلْحَمْدُ", latin: "alhamdu" },
          { arabic: "مُفْلِحُوْنَ", latin: "muflihuuna" }
        ]
      },
      {
        id: "iqro4-3",
        title: "Pelajaran 3: Huruf Qalqalah (ق ط ب ج د)",
        titleEn: "Lesson 3: Qalqalah Echo Letters",
        tip: "Pantulkan bunyi huruf ق ط ب ج د ketika sukun tanpa mengubahnya menjadi vokal penuh.",
        tipEn: "Bounce ق ط ب ج د when vowelless without turning it into a full vowel.",
        items: [
          { arabic: "أَبْ أَجْ أَدْ", latin: "ab - aj - ad", note: "Pantulan ringan" },
          { arabic: "أَقْ أَطْ", latin: "aq - ath", note: "Pantulan tebal" },
          { arabic: "يَدْخُلُوْنَ", latin: "yadkhuluuna" },
          { arabic: "يَجْعَلُوْنَ", latin: "yaj'aluuna" },
          { arabic: "خَلَقْنَا", latin: "khalaqnaa" },
          { arabic: "لَقَدْ خَلَقْنَا", latin: "laqad khalaqnaa" }
        ]
      },
      {
        id: "iqro4-4",
        title: "Pelajaran 4: Mad Layyin (ai & au)",
        titleEn: "Lesson 4: Soft Diphthongs (ai & au)",
        tip: "Fathah bertemu Ya sukun dibaca 'ai'; Fathah bertemu Wau sukun dibaca 'au' secara lembut.",
        tipEn: "Fathah + silent Ya = 'ai'; Fathah + silent Wau = 'au' smoothly.",
        items: [
          { arabic: "بَيْتٍ", latin: "baitin" },
          { arabic: "خَوْفٍ", latin: "khaufin" },
          { arabic: "يَوْمَئِذٍ", latin: "yauma-idzin" },
          { arabic: "عَلَيْهِمْ", latin: "'alaihim" },
          { arabic: "قَوْلًا", latin: "qaulan" },
          { arabic: "لَيْلَةِ الْقَدْرِ", latin: "lailatil qadri" }
        ]
      }
    ]
  },
  {
    volume: 5,
    title: "Iqro 5 — Tasydid, Alif Lam & Waqaf",
    titleEn: "Iqro 5 — Tasydid, Alif Lam & Waqaf",
    level: "Mahir Awal",
    levelEn: "Upper-Intermediate",
    description: "Membaca huruf bertasydid (dobel), membedakan Alif Lam Qamariyah & Syamsiyah, Ghunnah, serta cara berhenti (Waqaf).",
    descriptionEn: "Read doubled letters (Tasydid), Alif Lam Qamariyah vs. Syamsiyah, nasal Ghunnah, and pausing rules (Waqaf).",
    focusPoints: [
      "Tasydid (ـّ) dibaca menekan/dobel; khusus نّ dan مّ ditahan berdengung (Ghunnah) 2 harakat.",
      "Alif Lam Qamariyah: Lam sukun dibaca jelas (اَلْقَمَرُ). Alif Lam Syamsiyah: Lam melebur ke huruf berikutnya (اَلشَّمْسُ).",
      "Waqaf (berhenti) di akhir ayat mematikan harakat huruf terakhir; Fathatain dibaca Mad 'Iwadh 2 harakat."
    ],
    focusPointsEn: [
      "Tasydid (ـّ) doubles the consonant; نّ and مّ carry a 2-count nasal hum (Ghunnah).",
      "Alif Lam Qamariyah pronounces the L clearly; Syamsiyah assimilates into the next letter.",
      "Waqaf pauses by silencing the final vowel; final Fathatain becomes a 2-count 'aa'."
    ],
    lessons: [
      {
        id: "iqro5-1",
        title: "Pelajaran 1: Tasydid & Ghunnah (نّ / مّ)",
        titleEn: "Lesson 1: Tasydid & Nasal Ghunnah",
        tip: "Tahan dengung di pangkal hidung selama 2 harakat pada huruf نّ dan مّ.",
        tipEn: "Hold the nasal resonance for 2 counts on نّ and مّ.",
        items: [
          { arabic: "إِنَّ", latin: "inna", note: "Ghunnah 2 harakat" },
          { arabic: "ثُمَّ", latin: "tsumma", note: "Ghunnah 2 harakat" },
          { arabic: "رَبِّ الْعَالَمِيْنَ", latin: "rabbil 'aalamiin" },
          { arabic: "إِيَّاكَ نَعْبُدُ", latin: "iyyaaka na'budu" },
          { arabic: "عَمَّ يَتَسَاءَلُوْنَ", latin: "'amma yatasaa-aluun" },
          { arabic: "إِنَّا أَعْطَيْنَاكَ", latin: "innaa a'thainaaka" }
        ]
      },
      {
        id: "iqro5-2",
        title: "Pelajaran 2: Alif Lam Qamariyah & Syamsiyah",
        titleEn: "Lesson 2: Alif Lam Qamariyah & Syamsiyah",
        tip: "Qamariyah: huruf Lam berharakat sukun dibaca 'al-'. Syamsiyah: langsung masuk ke huruf bertasydid.",
        tipEn: "Qamariyah pronounces 'al-'. Syamsiyah skips 'l' and doubles the sun letter.",
        items: [
          { arabic: "اَلْحَمْدُ لِلّٰهِ", latin: "alhamdulillaah", note: "Qamariyah" },
          { arabic: "اَلْكِتَابُ", latin: "alkitaabu", note: "Qamariyah" },
          { arabic: "اَلرَّحْمٰنِ الرَّحِيْمِ", latin: "arrahmaanir rahiim", note: "Syamsiyah" },
          { arabic: "وَالضُّحٰى", latin: "wadh-dhuhaa", note: "Syamsiyah" },
          { arabic: "وَالشَّمْسِ", latin: "wasy-syamsi", note: "Syamsiyah" },
          { arabic: "وَالْقَمَرِ", latin: "walqamari", note: "Qamariyah" }
        ]
      },
      {
        id: "iqro5-3",
        title: "Pelajaran 3: Latihan Waqaf (Berhenti)",
        titleEn: "Lesson 3: Waqaf (Pausing at End of Verse)",
        tip: "Ta Marbutah (ة) ketika diwaqafkan berubah bunyi menjadi 'h' sukun (هْ).",
        tipEn: "Ta Marbutah (ة) when paused turns into a silent 'h' sound.",
        items: [
          { arabic: "قُلْ هُوَ اللّٰهُ أَحَدٌ", latin: "qul huwallaahu ahad", note: "Waqaf Qalqalah" },
          { arabic: "لَمْ يَلِدْ وَلَمْ يُوْلَدْ", latin: "lam yalid wa lam yuulad" },
          { arabic: "نَارٌ حَامِيَةٌ", latin: "naarun haamiyah", note: "Ta Marbutah → h" },
          { arabic: "عَلِيْمًا حَكِيْمًا", latin: "'aliiman hakiimaa", note: "Mad 'Iwadh" },
          { arabic: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ", latin: "bismillaahir rahmaanir rahiim" }
        ]
      },
      {
        id: "iqro5-4",
        title: "Pelajaran 4: Mad Wajib & Mad Jaiz (4–5 Harakat)",
        titleEn: "Lesson 4: Extended Mad (4–5 Counts)",
        tip: "Tanda garis melengkung (~) menunjukkan bacaan panjang 4–5 harakat sebelum Hamzah atau Tasydid.",
        tipEn: "The tilde (~) indicates holding the vowel for 4–5 counts before Hamza or Tasydid.",
        items: [
          { arabic: "جَاءَ نَصْرُ اللّٰهِ", latin: "jaaaa-a nashrullaah", note: "Mad Wajib 4–5 harakat" },
          { arabic: "وَلَا أَنْتُمْ", latin: "walaaaa antum", note: "Mad Jaiz 4–5 harakat" },
          { arabic: "السَّمَاءِ", latin: "assamaaaa-i" },
          { arabic: "وَلَا الضَّالِّيْنَ", latin: "waladh-dhaaaalliiin", note: "Mad Lazim 6 harakat" }
        ]
      }
    ]
  },
  {
    volume: 6,
    title: "Iqro 6 — Tajwid Lengkap & Ayat Pilihan",
    titleEn: "Iqro 6 — Complete Tajweed & Qur'an Verses",
    level: "Mahir / Siap Al-Qur'an",
    levelEn: "Advanced / Qur'an Ready",
    description: "Penerapan hukum Nun Sukun/Tanwin (Idzhar, Idgham, Iqlab, Ikhfa'), Mim Sukun, huruf Muqatha'ah, dan bacaan ayat Al-Qur'an secara tartil.",
    descriptionEn: "Apply Nun Sukun/Tanwin rules (Idzhar, Idgham, Iqlab, Ikhfa), Mim Sukun, Muqatha'ah letters, and fluent Qur'an recitation.",
    focusPoints: [
      "Idzhar: baca jelas saat نْ/tanwin bertemu ء ه ع ح غ خ.",
      "Idgham Bighunnah: lebur berdengung saat bertemu ي ن م و; Bilaghunnah: lebur tanpa dengung saat bertemu ل ر.",
      "Iqlab: bunyi 'n' berubah menjadi 'm' berdengung saat bertemu ب; Ikhfa': samar berdengung pada 15 huruf lainnya."
    ],
    focusPointsEn: [
      "Idzhar: clear pronunciation before throat letters (ء ه ع ح غ خ).",
      "Idgham: merge with nasal hum before ي ن م و, or without hum before ل ر.",
      "Iqlab: 'n' turns into a nasal 'm' before ب; Ikhfa: concealed nasal sound on the 15 remaining letters."
    ],
    lessons: [
      {
        id: "iqro6-1",
        title: "Pelajaran 1: Idzhar & Idgham",
        titleEn: "Lesson 1: Idzhar & Idgham",
        tip: "Idzhar dibaca jelas tanpa dengung; Idgham Bighunnah ditahan dengung 2 harakat.",
        tipEn: "Idzhar is crisp with no nasal hold; Idgham Bighunnah holds a 2-count hum.",
        items: [
          { arabic: "مِنْ خَوْفٍ", latin: "min khaufin", note: "Idzhar Halqi (نْ + خ)" },
          { arabic: "سَلَامٌ هِيَ", latin: "salaamun hiya", note: "Idzhar Halqi (ـٌ + ه)" },
          { arabic: "مَنْ يَعْمَلْ", latin: "may-ya'mal", note: "Idgham Bighunnah (نْ + ي)" },
          { arabic: "مِنْ رَبِّهِمْ", latin: "mir-rabbihim", note: "Idgham Bilaghunnah (نْ + ر)" },
          { arabic: "هُدًى لِلْمُتَّقِيْنَ", latin: "hudal lilmuttaqiin", note: "Idgham Bilaghunnah (ـً + ل)" }
        ]
      },
      {
        id: "iqro6-2",
        title: "Pelajaran 2: Iqlab & Ikhfa' Haqiqi",
        titleEn: "Lesson 2: Iqlab & Ikhfa' Haqiqi",
        tip: "Iqlab merapatkan bibir lembut ('m'); Ikhfa' menyamarkan bunyi 'n' mendekati makhraj huruf berikutnya.",
        tipEn: "Iqlab closes lips gently ('m'); Ikhfa conceals 'n' toward the next letter's articulation.",
        items: [
          { arabic: "مِنْ بَعْدِ", latin: "mim-ba'di", note: "Iqlab (نْ + ب)" },
          { arabic: "سَمِيْعٌ بَصِيْرٌ", latin: "samii'um bashiir", note: "Iqlab (ـٌ + ب)" },
          { arabic: "مِنْ شَرِّ", latin: "ming-syarri", note: "Ikhfa' (نْ + ش)" },
          { arabic: "أَنْفُسَكُمْ", latin: "angfusakum", note: "Ikhfa' (نْ + ف)" },
          { arabic: "كُنْتُمْ", latin: "kungtum", note: "Ikhfa' (نْ + ت)" }
        ]
      },
      {
        id: "iqro6-3",
        title: "Pelajaran 3: Huruf Muqatha'ah (Fawatihus Suwar)",
        titleEn: "Lesson 3: Muqatha'ah Opening Letters",
        tip: "Huruf pembuka surah dibaca sesuai nama hurufnya dengan panjang mad yang sesuai (2 atau 6 harakat).",
        tipEn: "Opening letters are read by their letter names with proper 2- or 6-count elongations.",
        items: [
          { arabic: "الٓمٓ", latin: "Alif Laaaam Miiiim", note: "ل & م 6 harakat" },
          { arabic: "يٰسٓ", latin: "Yaa Siiiin", note: "ي 2, س 6 harakat" },
          { arabic: "طٰهٰ", latin: "Thaa Haa", note: "Masing-masing 2 harakat" },
          { arabic: "حٰمٓ", latin: "Haa Miiiim", note: "ح 2, م 6 harakat" },
          { arabic: "قٓ", latin: "Qaaaaf", note: "6 harakat + qalqalah" }
        ]
      },
      {
        id: "iqro6-4",
        title: "Pelajaran 4: Praktek Baca Ayat Al-Qur'an (Tartil)",
        titleEn: "Lesson 4: Full Qur'an Verse Practice",
        tip: "Gabungkan seluruh kaidah mad, ghunnah, qalqalah, dan waqaf dengan tenang dan tartil.",
        tipEn: "Combine mad, ghunnah, qalqalah, and waqaf rules calmly and fluently.",
        items: [
          { arabic: "قُلْ أَعُوْذُ بِرَبِّ النَّاسِ", latin: "Qul a'uudzu birabbin naas", note: "QS. An-Nas: 1" },
          { arabic: "مَلِكِ النَّاسِ", latin: "Malikin naas", note: "QS. An-Nas: 2" },
          { arabic: "إِلٰهِ النَّاسِ", latin: "Ilaahin naas", note: "QS. An-Nas: 3" },
          { arabic: "مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ", latin: "Min syarril waswaasil khannaas", note: "QS. An-Nas: 4" },
          { arabic: "فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ", latin: "Fabi-ayyi aalaa-i rabbikumaa tukadzdzibaan", note: "QS. Ar-Rahman: 13" }
        ]
      }
    ]
  }
];
