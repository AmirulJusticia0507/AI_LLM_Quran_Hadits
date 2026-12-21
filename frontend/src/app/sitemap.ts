import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

const ROUTES = [
  "/", "/quran", "/hadith", "/rujukan", "/matan", "/jadwal", "/dzikir", "/asmaul", "/doa", "/kiblat",
  "/tajweed", "/iqro", "/lanjutan-iqro-6", "/multazam", "/haflah", "/balaghoh", "/belajar", "/tazkiyah", "/aqidah", "/fiqh", "/ushul-fiqh", "/musthalah-hadits",
  "/peradaban", "/parenting", "/ulumul-quran", "/faraidh", "/adab-digital", "/muslimah", "/siyasah",
  "/fitnah-akhir-zaman", "/kisah-nabi", "/islam-nusantara", "/sahabat-surga", "/lingkungan", "/fiqh-dakwah",
  "/munakahat", "/muamalah", "/integritas", "/komparasi", "/sains", "/makanan-halal", "/medis", "/sirah",
  "/alam-ghaib", "/adab-ikhtilaf", "/zakat-kontemporer", "/wakaf", "/jenazah-praktis", "/ilmu-tafsir",
  "/nahwu-dasar", "/adab-profesi", "/hukum-keluarga-indonesia", "/ekonomi-syariah", "/fiqh-ramadan",
  "/sharaf-dasar", "/tadabbur-juz-amma", "/fiqh-haji-umrah", "/fiqh-qurban-aqiqah", "/psikologi-islam",
  "/imam-madzhab", "/fiqh-kontemporer", "/ilmu-qiraat", "/kalkulator-zakat", "/kalkulator-waris",
  "/kuis-islam", "/kalkulator-fidyah", "/flashcard-quran", "/kalender-hijriah",
  "/fiqh-safar", "/fiqh-hiburan", "/metode-tahfidz", "/adab-menuntut-ilmu", "/birrul-walidain",
  "/baitul-maqdis", "/khulafaur-rasyidin", "/tracker-khatam", "/kalkulator-safar",
  "/fiqh-jamaah-sujud", "/kisah-pilihan-quran", "/sejarah-dinasti-islam", "/panduan-muallaf",
  "/adab-lisan-majelis", "/mutabaah-yaumiyah", "/kalkulator-qurban",
  "/tadabbur-asmaul-husna", "/tadabbur-surat-pilihan", "/fiqh-sumpah-kaffarah",
  "/fiqh-wasiat-hibah", "/kepemimpinan-islami", "/kalkulator-kaffarah", "/doa-asmaul-husna",
  "/fiqh-darah-wanita", "/fiqh-properti-gadai", "/adab-tidur-mimpi", "/ilmuwan-muslim",
  "/kaligrafi-islam", "/simulasi-murabahah", "/panduan-haid",
  "/fiqh-pasien", "/fiqh-sembelihan-halal", "/masjid-bersejarah", "/ilmu-mantik-munazharah",
  "/fiqh-jinayat-hudud", "/aqidah-ahlussunnah", "/fiqh-sosial-kemanusiaan", "/takhrij-hadits", "/manajemen-waktu-islami",
  "/ilmu-falak", "/fiqh-ketenagakerjaan", "/harmoni-rumah-tangga", "/sejarah-pendidikan-islam",
  "/fiqh-hari-raya", "/adab-jalan-raya", "/lembaga-islam-indonesia", "/manhaj-nu-muhammadiyah", "/hadits-arbain", "/qawaid-fiqhiyyah", "/shalat-sunnah", "/shalat-jumat", "/khutbah-ied", "/shalat-khusus", "/fiqh-masjid", "/fiqh-kebencanaan", "/ruqyah-syariyyah", "/adab-bertetangga", "/ibadah-lansia", "/fiqh-pemuda", "/etika-ai-privasi", "/ulama-nusantara", "/baca-kitab-kuning", "/fiqh-minoritas-perantau", "/fiqh-disabilitas", "/kesehatan-olahraga-islam", "/seni-budaya-islam", "/fiqh-satwa-peliharaan", "/persiapan-pranikah", "/dunia-islam-modern", "/fiqh-pakaian-perhiasan", "/fiqh-utang-piutang", "/fiqh-kosmetik-obat", "/adab-bertamu-jamuan", "/fiqh-pertanian-pangan", "/etika-jurnalistik-riset", "/adab-takziah-ziarah", "/fiqh-yatim-adopsi", "/fiqh-kelautan-nelayan", "/perbandingan-mazhab-praktis", "/fiqh-penerbangan-antariksa", "/kitab-safinatun-naja", "/kitab-matan-taqrib", "/kitab-talimul-mutaallim", "/kitab-nashaihul-ibad", "/kitab-aqidatul-awam", "/kitab-al-ajurrumiyyah", "/fiqh-digital", "/fiqh-thaharah", "/generasi-tabiin", "/doa-para-nabi", "/asbabun-nuzul", "/riyadhus-shalihin", "/kosakata-quran", "/otentisitas-wahyu", "/fiqh-talak-iddah", "/sahabiyah-teladan",
  "/hijaiyah", "/praktik-ibadah", "/panduan-ibadah", "/silsilah-habaib", "/kamus-arab", "/penyusun-khutbah", "/nama-islami", "/masjid-terdekat", "/about", "/help", "/masukan", "/privacy", "/terms"
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
