"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Copy, FileText, Printer, Sparkles, Type } from "lucide-react";

type KhutbahType = "jumat" | "idul-fitri" | "idul-adha";
type DurationMode = "ringkas" | "standar";

interface KhutbahTemplate {
  id: string;
  type: KhutbahType;
  label: string;
  badge: string;
  title: string;
  dalil: string;
  introParagraph: string;
  points: { heading: string; body: string; detailExtra: string }[];
  closingCall: string;
  secondKhutbahMessage: string;
}

const TEMPLATES: KhutbahTemplate[] = [
  {
    id: "jumat-akhir-tahun",
    type: "jumat",
    label: "Refleksi Akhir Tahun: Muhasabah Umur, Amanah, & Waktu",
    badge: "Akhir Tahun",
    title: "Pergantian Tahun: Bukan Sekadar Berganti Angka, Melainkan Berkurangnya Jatah Umur",
    dalil: "يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَلْتَنظُرْ نَفْسٌ مَّا قَدَّمَتْ لِغَدٍ (QS. Al-Hasyr: 18)",
    introParagraph:
      "Kita berada di penghujung tahun. Banyak orang menyambut pergantian tahun dengan hiruk-pikuk, kembang api, dan hitungan mundur tanpa menyadari bahwa sesungguhnya jatah umur kita di dunia baru saja berkurang satu tahun lagi.",
    points: [
      {
        heading: "1. Audit Kualitas Ibadah",
        body: "Mari bertanya pada diri sendiri: apakah shalat lima waktu kita di tahun ini lebih khusyuk dan tepat waktu dibanding tahun lalu? Berapa juz Al-Qur'an yang sudah kita baca dan amalkan?",
        detailExtra:
          "Jangan sampai tahun berganti, tetapi shalat masih sering ditunda dan mushaf Al-Qur'an hanya menjadi pajangan di rumah."
      },
      {
        heading: "2. Audit Amanah, Utang, & Hak Sesama",
        body: "Sebelum menutup catatan tahun ini, periksa apakah ada utang yang belum dilunasi, janji kerja yang belum ditunaikan, atau hati saudara yang pernah kita lukai.",
        detailExtra:
          "Taubat kepada Allah atas dosa pribadi memerlukan penyesalan, sedangkan urusan hak manusia harus diselesaikan dengan meminta maaf dan mengembalikan haknya."
      },
      {
        heading: "3. Audit Penggunaan Waktu di Era Layar",
        body: "Demi masa, sesungguhnya manusia berada dalam kerugian kecuali yang beriman dan beramal shalih (QS. Al-Asr). Berapa jam setiap hari waktu kita habis di layar ponsel dibanding untuk keluarga dan ilmu?",
        detailExtra:
          "Tahun baru bagi seorang mukmin adalah tekad baru untuk memperbaiki shalat, menjaga lisan, dan lebih hadir untuk keluarga."
      }
    ],
    closingCall:
      "Jadikan malam pergantian tahun sebagai momen syukur, doa kebaikan, dan muhasabah bersama keluarga tanpa pemborosan.",
    secondKhutbahMessage:
      "Di khutbah kedua ini, marilah kita memperbanyak istighfar atas kelalaian selama setahun ke belakang dan memohon keberkahan sisa umur di tahun mendatang."
  },
  {
    id: "jumat-akhir-zaman-digital",
    type: "jumat",
    label: "Akhir Zaman: Fitnah Layar, Hoaks, & Hilangnya Amanah",
    badge: "Akhir Zaman",
    title: "Menjaga Iman di Tengah Fitnah Layar, Hoaks, & Krisis Amanah",
    dalil: "يَا أَيُّهَا الَّذِينَ آمَنُوا إِن جَاءَكُمْ فَاسِقٌ بِنَبَإٍ فَتَبَيَّنُوا (QS. Al-Hujurat: 6)",
    introParagraph:
      "Rasulullah ﷺ mengingatkan bahwa menjelang akhir zaman akan datang fitnah bagaikan potongan malam yang gelap (HR. Muslim no. 118). Hari ini, fitnah itu sering kali masuk langsung ke ruang pribadi kita melalui layar gawai.",
    points: [
      {
        heading: "1. Derasnya Hoaks & Adu Domba Algoritma",
        body: "Berita bohong, potongan video di luar konteks, hingga rekayasa suara dan gambar kini mudah memicu kemarahan dan perpecahan di antara sesama Muslim.",
        detailExtra:
          "Allah memerintahkan kita untuk melakukan tabayyun (verifikasi) sebelum mempercayai atau meneruskan sebuah kabar agar tidak menzalimi orang lain."
      },
      {
        heading: "2. Menjaga Lisan dan Jempol di Media Sosial",
        body: "Setiap komentar yang kita ketik, setiap unggahan yang kita bagikan, seluruhnya dicatat oleh malaikat dan kelak dimintai pertanggungjawaban (QS. Qaf: 18).",
        detailExtra:
          "Jangan biarkan jempol kita lebih cepat daripada akal sehat dan kasih sayang kita sebagai sesama mukmin."
      },
      {
        heading: "3. Bersegera Beramal Shalih Sebelum Datang Kesibukan",
        body: "Mengingat tanda-tanda akhir zaman bukan untuk berspekulasi tentang tanggal kiamat, melainkan agar kita bersegera memperkuat shalat, kejujuran, dan kepedulian nyata.",
        detailExtra:
          "Orang yang selamat di zaman penuh fitnah adalah mereka yang teguh memegang Al-Qur'an, menjaga amanah kerja, dan menjauhi perpecahan."
      }
    ],
    closingCall:
      "Mari lakukan 'puasa jempol' dari komentar buruk dan biasakan menyaring setiap informasi sebelum membagikannya.",
    secondKhutbahMessage:
      "Semoga Allah melindungi lisan, pandangan, dan keluarga kita dari fitnah dunia maya maupun fitnah akhir zaman."
  },
  {
    id: "jumat-akhir-zaman-ekonomi",
    type: "jumat",
    label: "Akhir Zaman: Menjaga Kehalalan Harta & Ketenangan Jiwa",
    badge: "Akhir Zaman",
    title: "Menjaga Kehalalan Nafkah di Tengah Tekanan Ekonomi & Kecemasan",
    dalil: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ (QS. Ath-Thalaq: 2–3)",
    introParagraph:
      "Nabi ﷺ pernah mengingatkan akan datangnya suatu masa ketika manusia tidak lagi peduli apakah hartanya diperoleh dari jalan yang halal atau haram (HR. Bukhari no. 2059). Di tengah tekanan biaya hidup hari ini, ujian itu sangat nyata.",
    points: [
      {
        heading: "1. Menjauhi Jalan Pintas Haram (Riba & Judi Online)",
        body: "Banyak rumah tangga retak bukan karena kurangnya rezeki, melainkan karena terjerat pinjaman ribawi dan kecanduan judi online yang menjanjikan keuntungan semu.",
        detailExtra:
          "Harta yang sedikit namun halal dan berkah jauh lebih menenangkan jiwa daripada limpahan harta yang mengundang kegelisahan dan murka Allah."
      },
      {
        heading: "2. Tawakal yang Diiringi Ikhtiar Jujur",
        body: "Allah menjamin jalan keluar dan rezeki dari arah yang tidak disangka bagi hamba yang bertakwa dan bekerja dengan jujur.",
        detailExtra:
          "Jaga amanah di tempat kerja atau dalam berdagang: tidak mengurangi timbangan, tidak menipu kualitas, dan tidak korupsi sekecil apa pun."
      },
      {
        heading: "3. Menghidupkan Solidaritas Sosial Masjid",
        body: "Bagi jamaah yang Allah beri kelapangan rezeki, perhatikan tetangga yang sedang kesulitan. Infaq, zakat, dan bantuan usaha halal adalah penguat umat.",
        detailExtra:
          "Masjid seharusnya menjadi tempat warga saling menguatkan, bukan hanya ramai beribadah secara individual."
      }
    ],
    closingCall:
      "Marilah kita periksa kembali sumber nafkah keluarga kita dan saling menolong saudara yang sedang sempit rezekinya.",
    secondKhutbahMessage:
      "Ya Allah, cukupkanlah kami dengan rezeki-Mu yang halal sehingga kami tidak perlu mencari yang Engkau haramkan."
  },
  {
    id: "jumat-keluarga-masjid",
    type: "jumat",
    label: "Solutif: Ketahanan Keluarga & Masjid sebagai Ruang Aman",
    badge: "Keluarga & Umat",
    title: "Menjaga Benteng Keluarga & Menghidupkan Masjid Ramah Jamaah",
    dalil: "يَا أَيُّهَا الَّذِينَ آمَنُوا قُوا أَنفُسَكُمْ وَأَهْلِيكُمْ نَارًا (QS. At-Tahrim: 6)",
    introParagraph:
      "Kesibukan mencari nafkah sering membuat orang tua hadir secara fisik di rumah, namun abai secara emosional dan spiritual. Padahal benteng pertama umat di akhir zaman adalah keluarga yang hangat dan beriman.",
    points: [
      {
        heading: "1. Hadir Sepenuhnya untuk Pasangan dan Anak",
        body: "Anak-anak membutuhkan teladan nyata shalat, kelembutan bicara, dan telinga yang mau mendengar—bukan sekadar fasilitas materi.",
        detailExtra:
          "Luangkan minimal 15 menit tanpa gawai setiap malam untuk berbincang, mengaji, dan mendoakan anak-anak kita."
      },
      {
        heading: "2. Komunikasi Hangat Mencegah Pelarian Negatif",
        body: "Ketika rumah terasa kering dari kasih sayang dan hanya berisi tuntutan, anak muda rentan mencari pelarian di pergaulan atau konten yang merusak.",
        detailExtra:
          "Teladani Nabi ﷺ yang selalu lembut, penuh senyum, dan menghargai perasaan anggota keluarganya."
      },
      {
        heading: "3. Masjid Ramah Anak, Pemuda, & Pekerja",
        body: "Mari jadikan masjid kita sejuk bagi semua kalangan: ramah bagi anak-anak dengan bimbingan lembut, serta menjadi tempat istirahat batin bagi para pekerja.",
        detailExtra:
          "Jangan biarkan masjid hanya penuh di hari Jum'at lalu sepi di waktu Subuh, Ashar, dan Isya."
      }
    ],
    closingCall:
      "Pulang dari Jum'at ini, sapa keluarga dengan senyum dan ajak mereka shalat berjamaah serta berdoa bersama.",
    secondKhutbahMessage:
      "Semoga Allah menganugerahkan kepada kita pasangan dan keturunan yang menjadi penyejuk mata (Qurrata A'yun)."
  },
  {
    id: "idul-fitri-2027",
    type: "idul-fitri",
    label: "Idul Fitri 2027 (1448 H): Menjaga Fitrah & Silaturahim",
    badge: "Idul Fitri 2027",
    title: "Merawat Kesucian Fitrah & Silaturahim Melampaui Layar",
    dalil: "وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ (QS. Ali Imran: 134)",
    introParagraph:
      "Gema takbir, tahmid, dan tahlil berkumandang sejak terbenam matahari hingga pagi ini. Setelah sebulan penuh ditempa oleh puasa, tilawah, dan qiyamul lail, hari ini kita merayakan kemenangan melawan hawa nafsu.",
    points: [
      {
        heading: "1. Fitrah Bukan Kebebasan Kembali Bermaksiat",
        body: "Idul Fitri berarti kembali kepada kesucian hati dan ketaatan. Jangan biarkan kebiasaan baik selama Ramadan—seperti menjaga shalat dan menahan amarah—berhenti hari ini.",
        detailExtra:
          "Tanda diterimanya amal di bulan Ramadan adalah lahirnya konsistensi kebaikan di bulan Syawal dan sebelas bulan berikutnya."
      },
      {
        heading: "2. Memaafkan & Melunakkan Ego",
        body: "Allah mencintai hamba-hamba yang mampu menahan amarah dan memaafkan kesalahan sesama (QS. Ali Imran: 134). Momen Syawal adalah kesempatan terbaik mengakhiri perselisihan keluarga.",
        detailExtra:
          "Tidak perlu menunggu siapa yang paling benar; orang yang memulai permohonan maaf dan menyambung silaturahim lebih dulu adalah yang paling mulia."
      },
      {
        heading: "3. Silaturahim Nyata Melampaui Pesan Singkat",
        body: "Ucapan maaf di layar ponsel memang baik, namun mengunjungi orang tua, kerabat sepuh, dan tetangga secara langsung jauh lebih menghangatkan hati.",
        detailExtra:
          "Zakat fitrah yang telah kita tunaikan menyempurnakan puasa sekaligus memastikan saudara dhuafa ikut merasakan kebahagiaan pagi ini."
      }
    ],
    closingCall:
      "Taqabbalallahu minna wa minkum. Mari jaga kesucian hati, lisan, dan kepedulian sosial pasca-Ramadan.",
    secondKhutbahMessage:
      "Di penghujung khutbah Idul Fitri ini, mari doakan kedua orang tua kita, keluarga kita, dan saudara Muslim di seluruh penjuru dunia."
  },
  {
    id: "idul-fitri-2028",
    type: "idul-fitri",
    label: "Idul Fitri 2028 (1449 H): Istiqamah & Kepedulian Sosial",
    badge: "Idul Fitri 2028",
    title: "Istiqamah Pasca-Ramadan: Menjaga Masjid Tetap Hidup Sepanjang Tahun",
    dalil: "إِنَّ الَّذِينَ قَالُوا رَبُّنَا اللَّهُ ثُمَّ اسْتَقَامُوا (QS. Fushshilat: 30)",
    introParagraph:
      "Setiap kali Syawal tiba, ada rasa haru melepas Ramadan sekaligus tantangan besar menanti di depan: bagaimana agar semangat ibadah yang menyala sebulan kemarin tetap hidup di hari-hari biasa?",
    points: [
      {
        heading: "1. Istiqamah Lebih Mulia daripada Sekadar Semangat Sesaat",
        body: "Amal yang paling dicintai Allah adalah amal yang dilakukan secara terus-menerus meskipun sedikit (HR. Bukhari no. 6464).",
        detailExtra:
          "Lanjutkan momentum Syawal dengan menunaikan puasa sunnah enam hari di bulan Syawal (HR. Muslim no. 1164) dan menjaga shalat berjamaah."
      },
      {
        heading: "2. Membawa Empati Puasa ke Kehidupan Nyata",
        body: "Puasa mengajarkan kita merasakan lapar agar kita peka terhadap tetangga yang kekurangan pangan sepanjang tahun.",
        detailExtra:
          "Zakat fitrah adalah pembuka; kepedulian infaq dan saling membantu di lingkungan RT/masjid harus terus berlanjut setelah Syawal."
      },
      {
        heading: "3. Menjaga Keharmonisan di Tengah Perbedaan",
        body: "Kembali ke fitrah berarti kembali menjadi pribadi yang menebar salam, kedamaian, dan manfaat bagi lingkungan sekitar.",
        detailExtra:
          "Hindari ghibah dan perdebatan tidak berguna yang dapat mengikis pahala puasa yang telah susah payah kita kumpulkan."
      }
    ],
    closingCall:
      "Semoga Ramadan yang telah berlalu meninggalkan bekas takwa yang nyata dalam ucapan, pekerjaan, dan rumah tangga kita.",
    secondKhutbahMessage:
      "Semoga Allah mempertemukan kita kembali dengan Ramadan tahun mendatang dalam keadaan iman yang lebih kokoh."
  },
  {
    id: "idul-adha-2027",
    type: "idul-adha",
    label: "Idul Adha 2027 (1448 H): Qurban sebagai Solidaritas Sosial",
    badge: "Idul Adha 2027",
    title: "Ibadah Qurban: Menyembelih Ego & Menguatkan Solidaritas Umat",
    dalil: "لَن يَنَالَ اللَّهَ لُحُومُهَا وَلَا دِمَاؤُهَا وَلَٰكِن يَنَالُهُ التَّقْوَىٰ مِنكُمْ (QS. Al-Hajj: 37)",
    introParagraph:
      "Pagi ini kita merayakan Idul Adha, hari raya pengorbanan yang mengabadikan keteladanan agung keluarga Nabi Ibrahim AS, Siti Hajar, dan Nabi Ismail AS.",
    points: [
      {
        heading: "1. Bukan Dagingnya, Melainkan Ketakwaan Hati",
        body: "Allah menegaskan dalam QS. Al-Hajj: 37 bahwa daging dan darah hewan qurban tidak sampai kepada-Nya; yang sampai kepada Allah adalah keikhlasan dan ketakwaan orang yang berqurban.",
        detailExtra:
          "Hewan terbaik yang kita pilih adalah cerminan kesungguhan kita mempersembahkan amal terbaik kepada Sang Pencipta."
      },
      {
        heading: "2. Menyembelih Sifat Serakah & Cinta Dunia Berlebihan",
        body: "Hakikat berkurban adalah melatih jiwa agar tidak diperbudak oleh harta, jabatan, atau ego pribadi.",
        detailExtra:
          "Bagi yang belum mampu berkurban hewan tahun ini, tetaplah berkurban dengan menyisihkan tenaga, doa, dan sedekah terbaik sesuai kemampuan."
      },
      {
        heading: "3. Jembatan Kasih Sayang di Tengah Tekanan Ekonomi",
        body: "Pembagian daging qurban memastikan saudara-saudara kita yang prasejahtera ikut merasakan kegembiraan dan gizi pangan di hari raya.",
        detailExtra:
          "Pastikan distribusi qurban berlangsung tertib, adil, dan menjangkau warga rentan di sekitar masjid."
      }
    ],
    closingCall:
      "Mari kita iringi penyembelihan hewan qurban dengan takbir Hari Tasyrik, syukur, dan keikhlasan hati.",
    secondKhutbahMessage:
      "Ya Allah, terimalah ibadah qurban kaum Muslimin dan mabrurkanlah ibadah haji saudara-saudara kami di Tanah Suci."
  },
  {
    id: "idul-adha-2028",
    type: "idul-adha",
    label: "Idul Adha 2028 (1449 H): Dialog Keluarga Ibrahim & Generasi",
    badge: "Idul Adha 2028",
    title: "Belajar dari Dialog Lembut Nabi Ibrahim AS & Ismail AS dalam Mendidik Generasi",
    dalil: "يَا بُنَيَّ إِنِّي أَرَىٰ فِي الْمَنَامِ أَنِّي أَذْبَحُكَ فَانظُرْ مَاذَا تَرَىٰ (QS. Ash-Shaffat: 102)",
    introParagraph:
      "Kisah pengorbanan Nabi Ibrahim AS bukan hanya tentang kepatuhan seorang ayah, melainkan juga tentang keberhasilan pendidikan keluarga yang melahirkan generasi beriman seperti Nabi Ismail AS.",
    points: [
      {
        heading: "1. Komunikasi Penuh Kasih Orang Tua dan Anak",
        body: "Dalam QS. Ash-Shaffat: 102, Nabi Ibrahim AS memanggil putranya dengan sapaan lembut 'Ya Bunayya' (wahai anakku tersayang) dan mengajaknya berdialog, bukan memaksakan kehendak secara kasar.",
        detailExtra:
          "Dari rumah yang penuh kasih sayang dan dialog terbuka itulah lahir anak yang menjawab: 'Lakukanlah apa yang diperintahkan kepadamu, insya Allah engkau mendapatiku termasuk orang yang sabar'."
      },
      {
        heading: "2. Ketabahan Ibu & Ikhtiar Maksimal Siti Hajar",
        body: "Perjuangan Siti Hajar berlari antara Shafa dan Marwah mengajarkan bahwa ketawakalan sejati selalu disertai ikhtiar terbaik untuk masa depan anak.",
        detailExtra:
          "Di era derasnya pengaruh layar dan pergaulan hari ini, anak-anak kita membutuhkan keteladanan nyata ayah dan ibu di rumah."
      },
      {
        heading: "3. Mewariskan Iman, Bukan Sekadar Harta",
        body: "Bekal paling berharga yang diwariskan Nabi Ibrahim AS kepada keturunannya adalah tauhid yang lurus, shalat yang terjaga, dan jiwa suka berbagi.",
        detailExtra:
          "Mari jadikan momentum Idul Adha ini untuk memperbaiki hubungan orang tua dan anak di rumah kita masing-masing."
      }
    ],
    closingCall:
      "Semoga Allah menjaga keluarga dan anak cucu kita dalam ketaatan sebagaimana Allah menjaga keluarga Nabi Ibrahim AS.",
    secondKhutbahMessage:
      "Ya Allah, karuniakanlah kepada kami keluarga yang sakinah dan generasi yang menjaga shalat serta Al-Qur'an."
  }
];

export default function PenyusunKhutbah() {
  const [selectedType, setSelectedType] = useState<KhutbahType>("jumat");
  const [selectedId, setSelectedId] = useState<string>("jumat-akhir-tahun");
  const [duration, setDuration] = useState<DurationMode>("standar");
  const [mosqueName, setMosqueName] = useState("");
  const [dkmNote, setDkmNote] = useState("");
  const [mimbarMode, setMimbarMode] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredTemplates = useMemo(
    () => TEMPLATES.filter((t) => t.type === selectedType),
    [selectedType]
  );

  const activeTemplate = useMemo(
    () => filteredTemplates.find((t) => t.id === selectedId) || filteredTemplates[0],
    [filteredTemplates, selectedId]
  );

  const handleTypeChange = (type: KhutbahType) => {
    setSelectedType(type);
    const first = TEMPLATES.find((t) => t.type === type);
    if (first) setSelectedId(first.id);
  };

  const isEid = activeTemplate.type !== "jumat";
  const openingTakbir1 = isEid
    ? "اَللَّهُ أَكْبَرُ (٩×) — Allahu Akbar 9x"
    : "";
  const openingTakbir2 = isEid
    ? "اَللَّهُ أَكْبَرُ (٧×) — Allahu Akbar 7x"
    : "";

  const fullPlainText = useMemo(() => {
    const headerMosque = mosqueName.trim() ? `Lokasi: ${mosqueName.trim()}\n` : "";
    const dkmSection = dkmNote.trim() ? `\n[Pesan/Pengumuman DKM]:\n${dkmNote.trim()}\n` : "";
    const pointsText = activeTemplate.points
      .map((p) =>
        duration === "standar"
          ? `${p.heading}\n${p.body} ${p.detailExtra}`
          : `${p.heading}\n${p.body}`
      )
      .join("\n\n");

    return `${activeTemplate.title}
${headerMosque}Jenis: ${activeTemplate.badge} (${duration === "ringkas" ? "Ringkas ±10 Menit" : "Standar ±15 Menit"})

=== KHUTBAH PERTAMA ===
${isEid ? `${openingTakbir1}\n` : ""}اَلْحَمْدُ لِلَّهِ نَحْمَدُهُ وَنَسْتَعِيْنُهُ وَنَسْتَغْفِرُهُ، وَنَعُوْذُ بِاللَّهِ مِنْ شُرُوْرِ أَنْفُسِنَا وَمِنْ سَيِّئَاتِ أَعْمَالِنَا. أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ. اَللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِيْنَ. أَمَّا بَعْدُ، فَيَا أَيُّهَا الْمُسْلِمُوْنَ، أُوْصِيْكُمْ وَنَفْسِيْ بِتَقْوَى اللَّهِ فَقَدْ فَازَ الْمُتَّقُوْنَ.

Jamaah yang dirahmati Allah,
${activeTemplate.introParagraph}

Dalil Utama:
${activeTemplate.dalil}

${pointsText}

${activeTemplate.closingCall}
بَارَكَ اللَّهُ لِيْ وَلَكُمْ فِي الْقُرْآنِ الْعَظِيْمِ، وَنَفَعَنِيْ وَإِيَّاكُمْ بِمَا فِيْهِ مِنَ الْآيَاتِ وَالذِّكْرِ الْحَكِيْمِ. أَقُوْلُ قَوْلِيْ هَذَا وَأَسْتَغْفِرُ اللَّهَ الْعَظِيْمَ لِيْ وَلَكُمْ.

=== DUDUK DI ANTARA DUA KHUTBAH ===

=== KHUTBAH KEDUA ===
${isEid ? `${openingTakbir2}\n` : ""}اَلْحَمْدُ لِلَّهِ حَمْدًا كَثِيْرًا كَمَا أَمَرَ. أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ. اَللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِيْنَ. أُوْصِيْكُمْ وَإِيَّايَ بِتَقْوَى اللَّهِ.

${activeTemplate.secondKhutbahMessage}
${dkmSection}
Doa Penutup:
اَللَّهُمَّ اغْفِرْ لِلْمُسْلِمِيْنَ وَالْمُسْلِمَاتِ، وَالْمُؤْمِنِيْنَ وَالْمُؤْمِنَاتِ، اَلْأَحْيَاءِ مِنْهُمْ وَالْأَمْوَاتِ. رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ. وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِيْنَ.`;
  }, [activeTemplate, dkmNote, duration, isEid, mosqueName, openingTakbir1, openingTakbir2]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullPlainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Ignore clipboard errors */
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="print:hidden space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              Alat Bantu Khatib & DKM
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              Penyusun Naskah Khutbah Jum&apos;at &amp; Ied
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Susun naskah khutbah siap baca lengkap dengan mukadimah Arab, rukun khutbah, dalil Al-Qur&apos;an/Hadits, serta tema segar yang tidak monoton.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/shalat-jumat"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Modul Shalat Jum&apos;at
            </Link>
            <Link
              href="/khutbah-ied"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900/50"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Modul Khutbah Ied
            </Link>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["jumat", "Khutbah Jum'at"],
                ["idul-fitri", "Khutbah Idul Fitri"],
                ["idul-adha", "Khutbah Idul Adha"],
              ] as const
            ).map(([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => handleTypeChange(type)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  selectedType === type
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Pilih Tema Khutbah
              </label>
              <select
                value={activeTemplate.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {filteredTemplates.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Panjang Naskah &amp; Durasi
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDuration("ringkas")}
                  className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                    duration === "ringkas"
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Ringkas (±10 mnt)
                </button>
                <button
                  type="button"
                  onClick={() => setDuration("standar")}
                  className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                    duration === "standar"
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Standar (±15 mnt)
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Nama Masjid / Lokasi (Opsional)
              </label>
              <input
                type="text"
                value={mosqueName}
                onChange={(e) => setMosqueName(e.target.value)}
                placeholder="Contoh: Masjid Al-Hikmah Jakarta"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Pesan / Pengumuman DKM di Khutbah II (Opsional)
              </label>
              <input
                type="text"
                value={dkmNote}
                onChange={(e) => setDkmNote(e.target.value)}
                placeholder="Contoh: Penggalangan infaq pangan warga..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMimbarMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                mimbarMode
                  ? "bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                  : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              {mimbarMode ? "Mode Baca Mimbar: Aktif (Teks Besar)" : "Aktifkan Mode Baca Mimbar"}
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Naskah Disalin" : "Salin Naskah"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-900 dark:hover:bg-slate-600 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Rendered Khutbah Script */}
      <article
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 sm:p-8 shadow-sm space-y-6 ${
          mimbarMode ? "text-lg leading-relaxed" : "text-base leading-relaxed"
        }`}
      >
        <header className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <FileText className="w-4 h-4" />
            <span>{activeTemplate.badge}</span>
            <span>•</span>
            <span>{duration === "ringkas" ? "Ringkas (±10 Menit)" : "Standar (±15 Menit)"}</span>
            {mosqueName.trim() && (
              <>
                <span>•</span>
                <span>{mosqueName.trim()}</span>
              </>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {activeTemplate.title}
          </h2>
        </header>

        <section className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Khutbah Pertama
          </h3>

          {isEid && (
            <p className="font-arabic text-xl sm:text-2xl text-right text-slate-900 dark:text-white bg-emerald-50/60 dark:bg-emerald-950/30 p-3 rounded-xl">
              {openingTakbir1}
            </p>
          )}

          <p className="font-arabic text-xl sm:text-2xl text-right leading-loose text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl">
            اَلْحَمْدُ لِلَّهِ نَحْمَدُهُ وَنَسْتَعِيْنُهُ وَنَسْتَغْفِرُهُ، وَنَعُوْذُ بِاللَّهِ مِنْ شُرُوْرِ أَنْفُسِنَا وَمِنْ سَيِّئَاتِ أَعْمَالِنَا. أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ. اَللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِيْنَ. أَمَّا بَعْدُ، فَيَا أَيُّهَا الْمُسْلِمُوْنَ، أُوْصِيْكُمْ وَنَفْسِيْ بِتَقْوَى اللَّهِ فَقَدْ فَازَ الْمُتَّقُوْنَ.
          </p>

          <p className="text-slate-700 dark:text-slate-200">
            <strong>Jamaah yang dirahmati Allah,</strong>
            <br />
            {activeTemplate.introParagraph}
          </p>

          <blockquote className="rounded-xl border-l-4 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-slate-800 dark:text-emerald-100 font-medium">
            {activeTemplate.dalil}
          </blockquote>

          <div className="space-y-4">
            {activeTemplate.points.map((point) => (
              <div key={point.heading} className="space-y-1">
                <h4 className="font-bold text-slate-900 dark:text-white">{point.heading}</h4>
                <p className="text-slate-700 dark:text-slate-200">
                  {point.body}
                  {duration === "standar" ? ` ${point.detailExtra}` : ""}
                </p>
              </div>
            ))}
          </div>

          <p className="text-slate-700 dark:text-slate-200 font-medium">
            {activeTemplate.closingCall}
          </p>

          <p className="font-arabic text-xl sm:text-2xl text-right leading-loose text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl">
            بَارَكَ اللَّهُ لِيْ وَلَكُمْ فِي الْقُرْآنِ الْعَظِيْمِ، وَنَفَعَنِيْ وَإِيَّاكُمْ بِمَا فِيْهِ مِنَ الْآيَاتِ وَالذِّكْرِ الْحَكِيْمِ. أَقُوْلُ قَوْلِيْ هَذَا وَأَسْتَغْفِرُ اللَّهَ الْعَظِيْمَ لِيْ وَلَكُمْ.
          </p>
        </section>

        <div className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400 py-2 border-y border-dashed border-slate-200 dark:border-slate-800">
          — Duduk Sejenak di Antara Dua Khutbah —
        </div>

        <section className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Khutbah Kedua &amp; Doa Penutup
          </h3>

          {isEid && (
            <p className="font-arabic text-xl sm:text-2xl text-right text-slate-900 dark:text-white bg-emerald-50/60 dark:bg-emerald-950/30 p-3 rounded-xl">
              {openingTakbir2}
            </p>
          )}

          <p className="font-arabic text-xl sm:text-2xl text-right leading-loose text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl">
            اَلْحَمْدُ لِلَّهِ حَمْدًا كَثِيْرًا كَمَا أَمَرَ. أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيْكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُوْلُهُ. اَللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِيْنَ. أُوْصِيْكُمْ وَإِيَّايَ بِتَقْوَى اللَّهِ.
          </p>

          <p className="text-slate-700 dark:text-slate-200">{activeTemplate.secondKhutbahMessage}</p>

          {dkmNote.trim() && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-sm text-amber-900 dark:text-amber-200">
              <strong>Pesan DKM:</strong> {dkmNote.trim()}
            </div>
          )}

          <p className="font-arabic text-xl sm:text-2xl text-right leading-loose text-slate-900 dark:text-white bg-emerald-50/60 dark:bg-emerald-950/30 p-4 rounded-xl">
            اَللَّهُمَّ اغْفِرْ لِلْمُسْلِمِيْنَ وَالْمُسْلِمَاتِ، وَالْمُؤْمِنِيْنَ وَالْمُؤْمِنَاتِ، اَلْأَحْيَاءِ مِنْهُمْ وَالْأَمْوَاتِ. رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ. وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِيْنَ.
          </p>
        </section>
      </article>
    </div>
  );
}
