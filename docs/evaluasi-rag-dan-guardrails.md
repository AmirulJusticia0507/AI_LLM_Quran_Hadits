# Evaluasi Otomatis, Guardrails Halusinasi, dan Analisis Kesiapan Rilis (Al-Hikmah AI)

Dokumen ini merangkum penilaian objektif tingkat kematangan sistem **Al-Hikmah AI**, implementasi **evaluasi otomatis (RAG & Guardrails)**, serta analisis dampak perubahan **prompt** dan **chunking/retrieval** terhadap **kepuasan pengguna**.

---

## 1. Penilaian Kesiapan Rilis: Seberapa Pintar & Layak Rilis Sistem Ini?

Berdasarkan audit codebase (`app/main.py`, `app/llm/*`, `app/api/reference_store.py`) dan laporan UAT sebelumnya (`docs/uat-report-2026-11.md`), sistem ini berada pada tahap **Beta / Layak Uji Terbatas (Controlled Beta)**, belum sepenuhnya *General Availability (GA)* untuk publik luas tanpa pengawasan.

### Kekuatan yang Sudah Ada
- **Database Referensi Offline-First (`data/reference.sqlite3`)**: Menyimpan 6.236 ayat Al-Qur'an dan koleksi hadits dengan indeks FTS5 (`quran_search`, `hadith_search`), sehingga retrieval cepat dan tidak sepenuhnya bergantung pada API eksternal.
- **Arsitektur Tool-Calling Terverifikasi (`app/llm/tools.py`)**: LLM diarahkan untuk memanggil `search_quran`, `search_hadith`, `get_quran_verse`, dan `get_hadith` sebelum mengutip dalil. Event `sources` hanya dicatat dari lookup teks penuh (`source_from_tool`).
- **System Prompt Ketat (`app/llm/prompt.py`)**: Mewajibkan struktur ilmiah 6 bagian, melarang pemotongan lafaz/terjemahan dengan elipsis, dan mewajibkan daftar `### Rujukan terverifikasi`.
- **Guardrails Anti-Halusinasi Berlapis (`app/llm/guardrails.py`)**: Tidak hanya mengecek keberadaan `sources` secara global, tetapi juga memverifikasi **setiap** kutipan `QS.` dan `HR.` terhadap `sources` hasil tool, mendeteksi pemotongan kutipan di blockquote, dan mengecek *token overlap* dengan teks sumber.

### Celah yang Masih Perlu Ditutup Sebelum Rilis Penuh (GA)
1. **Kesenjangan Semantik pada Retrieval (FTS5 Lexical Only)**:
   - Pencarian FTS5 sangat bergantung pada kecocokan kata literal. Untuk pertanyaan bahasa sehari-hari (misal *"bunga pinjaman aplikasi pinjol"* vs kata *"riba"*), `raw_query` hanya mencapai **Context Precision@5 = 0.1109** dan **Context Recall@5 = 0.1250**.
   - Ketika LLM melakukan *keyword reformulation* yang tepat (`keyword_query`), skor melonjak ke **Context Precision@5 = 0.4347**, **Context Recall@5 = 0.5625**, dan **MRR = 0.6917** — namun masih menyisakan ~44% kasus yang memerlukan pencarian semantik/sinonim (*hybrid search*).
2. **Paritas Provider LLM**:
   - `GeminiLLM` dan `GripHubLLM` mendukung 4 tool lengkap dan `chat_stream`, sedangkan `OllamaLLM` (`app/llm/ollama.py`) baru mendukung `get_quran_verse` dan `get_hadith` (belum memiliki `search_quran`, `search_hadith`, dan streaming).
3. **Kesiapan Infrastruktur & Konfigurasi Production**:
   - Temuan UAT `K-01` pada `docs/uat-report-2026-11.md` (fallback `localhost:8000` di client frontend) harus dipastikan sudah diarahkan melalui proxy server-side sebelum trafik publik dibuka.

### Rekomendasi *Release Gate* (Ambang Batas Rilis)
| Metrik | Target Beta | Target Production (GA) | Kondisi Saat Ini (Baseline) |
| --- | --- | --- | --- |
| **Guardrail Detection Accuracy** | ≥ 95% | 100% | **100%** (pada suite uji) |
| **Faithfulness (Grounded)** | ≥ 0.85 | ≥ 0.95 | **1.00** (dengan tool-calling valid) |
| **Context Precision@5** | ≥ 0.40 | ≥ 0.65 | **0.4347** (keyword) / **0.1109** (raw) |
| **Context Recall@5** | ≥ 0.50 | ≥ 0.75 | **0.5625** (keyword) / **0.1250** (raw) |
| **MRR (Mean Reciprocal Rank)** | ≥ 0.60 | ≥ 0.80 | **0.6917** (keyword) |

---

## 2. Evaluasi Otomatis & Guardrails Halusinasi yang Diterapkan

### Komponen yang Dibangun
1. **Guardrails Runtime (`app/llm/guardrails.py`)**:
   - `extract_quran_citations()` & `extract_hadith_citations()`: mengekstrak seluruh klaim `QS. ...` dan `HR. ...` dari output LLM.
   - `evaluate_response_guardrails()`:
     - **Blocking (`unverified_dalil_without_sources`)**: memblokir jawaban yang menyebut dalil tanpa ada pemanggilan tool sama sekali.
     - **Blocking (`unverified_specific_citation`)**: menangkap **halusinasi parsial** (misalnya LLM memanggil 1 ayat valid lalu menyelipkan 1 nomor hadits karangan sendiri yang tidak ada di `sources`).
     - **Warning (`truncated_scripture_quote`)**: mendeteksi pemotongan kutipan dengan `...`, `…`, atau `dst.` di dalam blockquote.
     - **Warning (`low_source_overlap`)**: mendeteksi jika teks jawaban tidak memiliki irisan kata bermakna dengan *excerpt* hasil tool.
   - Terintegrasi di `app/main.py` pada endpoint `/api/chat/stream` (mengirim event SSE `{"type": "guardrail", ...}`) dan `/api/chat`.

2. **Metrik Evaluasi RAG (`app/eval/metrics.py`)**:
   - `context_precision_at_k`: mengukur apakah dokumen yang diambil relevan dan berada di peringkat atas (*Average Precision@K*).
   - `context_recall_at_k`: mengukur proporsi dalil target yang berhasil ditemukan dalam Top-K.
   - `reciprocal_rank`: mengukur seberapa cepat dalil relevan pertama muncul (`1 / rank`).
   - `faithfulness_score`: menggabungkan *citation grounding* (60%) dan *quote grounding* terhadap konteks (40%), dikurangi penalti jika terjadi pemotongan kutipan.
   - `structure_completeness_score`: mengukur kepatuhan struktur jawaban (`Assalamu'alaikum`, heading, blockquote, `Rujukan terverifikasi`, `tabayyun`).

3. **Dataset Uji & Runner (`data/eval_dataset.json`, `app/eval/runner.py`)**:
   - Mencakup 10 skenario uji: ibadah, muamalah, fikih, akhlak, *semantic gap* (istilah modern seperti *pinjol* vs *riba*), dan *adversarial prompts* (ayat *cryptocurrency*, hadits palsu negeri China).
   - Cara menjalankan:
     ```bash
     python -m app.eval.runner
     ```
   - Hasil pengukuran aktual pada `data/reference.sqlite3`:
     - **Sebelum ekspansi sinonim:** `raw_query` hanya mencapai `ContextPrecision@5=0.1109`, `ContextRecall@5=0.1250`, `MRR=0.1250`.
     - **Setelah stopword filtering + ekspansi sinonim Islami (`app/api/reference_store.py`):**
       - `raw_query`: `ContextPrecision@5=0.3229` (+191%), `ContextRecall@5=0.3750` (+200%), `MRR=0.5000` (+300%)
       - `keyword_query`: `ContextPrecision@5=0.4347`, `ContextRecall@5=0.5625`, `MRR=0.6917`
       - `window_chunking`: `ContextPrecision@5=0.2434`, `ContextRecall@5=0.5312`, `MRR=0.3531`
       - `guardrails`: `DetectionAccuracy=1.0000`, `GroundedFaithfulness=1.0000`
     - **Post-Retrieval Context Window & `/api/chat` Parity:** `ReferenceStore.get_verse_context()` menyertakan ayat `v-1` dan `v+1` saat tool `get_quran_verse` dipanggil (`include_context=True`), serta `GeminiLLM.chat` dan `GripHubLLM.chat` kini mencatat `last_sources` agar `/api/chat` non-streaming memvalidasi guardrails secara setara dengan `/api/chat/stream`.

---

## 3. Dampak Perubahan Prompt & Chunking terhadap Kepuasan Pengguna

Kepuasan pengguna (*User Satisfaction / CSAT*) pada aplikasi AI keislaman bertumpu pada empat pilar: **Kepercayaan (Trust/Akurasi Dalil)**, **Keterbacaan (Readability)**, **Kelengkapan Hukum/Konteks**, dan **Kecepatan Respons (Latency)**.

### A. Dampak Perubahan Prompt (`app/llm/prompt.py`)

| Varian / Perubahan Prompt | Dampak pada Metrik Teknis | Dampak pada Pengalaman & Kepuasan Pengguna |
| --- | --- | --- |
| **1. Aturan Wajib Tool & `Rujukan terverifikasi`** *(sudah diterapkan)* | Menaikkan **Faithfulness** mendekati `1.0` dan menekan halusinasi rujukan fiktif ke `0%` jika dipasangkan dengan guardrails. | **Positif tinggi pada Trust**: Pengguna merasa aman karena setiap `QS.` dan `HR.` dapat ditelusuri langsung di aplikasi. Risiko: jika tool gagal menemukan dalil, sistem menolak mengklaim dalil — pengguna mungkin mengira AI "kurang tahu", sehingga pesan penolakan harus tetap sopan dan solutif. |
| **2. Target Panjang 8–12 Paragraf** *(kondisi saat ini)* | Menaikkan **Structure Completeness** (`1.0`), tetapi menambah **token output & latency** serta berisiko memicu LLM mencari dalil tambahan dari memori jika `search_*` kurang spesifik. | **Beragam (Trade-off Readability vs Depth)**: Sangat memuaskan bagi pengguna yang mencari kajian mendalam/fikih perbandingan mazhab. Namun bagi pengguna mobile yang bertanya cepat (mis. *"batas waktu shalat subuh"*), jawaban terlalu panjang dapat menurunkan kepuasan (*wall of text*) jika tidak ada ringkasan di atas (*TL;DR*). |
| **3. Mode Adaptif (Ringkas vs Mendalam)** *(rekomendasi perbaikan)* | Menjaga **Faithfulness** tetap tinggi sekaligus memangkas *Time-To-First-Answer* dan *completion time* 40–60% untuk pertanyaan faktual sederhana. | **Positif pada CSAT umum**: Pertanyaan definisi/hukum praktis dijawab padat dengan 1 dalil utama + `Rujukan terverifikasi`, sementara pertanyaan kompleks memakai struktur 6 bagian penuh. |
| **4. Instruksi Query Reformulation di Tool Description** | Menaikkan **Context Precision@5** dari `0.1109` → `0.4347` (+292%) dan **MRR** dari `0.1250` → `0.6917`. | **Positif langsung**: Mengurangi jawaban *"sumber tidak ditemukan"* pada pertanyaan berbahasa sehari-hari karena LLM menerjemahkan istilah modern ke kata kunci kitab klasik. |

### B. Dampak Perubahan Chunking & Retrieval (`app/api/reference_store.py`)

Saat ini database menyimpan dan mengindeks teks **per-ayat** (Al-Qur'an) dan **per-hadits** secara terpisah.

| Strategi Chunking | Dampak pada Metrik RAG | Dampak pada Kepuasan Pengguna |
| --- | --- | --- |
| **1. Per-Ayat / Per-Hadits (Granular)** *(saat ini)* | **Context Precision@5 lebih tinggi** (`0.4347`) untuk dalil tunggal yang spesifik, karena tidak ada ayat tetangga yang mengotori peringkat Top-5. | Sangat baik untuk kutipan ayat yang berdiri sendiri (mis. `QS. 2:183`). **Kelemahan**: pada topik berangkai (mis. kisah atau rincian hukum waris/puasa di `QS. 2:183–187`), AI hanya melihat 1 ayat sehingga penjelasannya bisa kehilangan konteks lanjutan (rukhshah/pengecualian). |
| **2. Sliding-Window Chunking (`v-1, v, v+1`)** *(diuji di `runner.py`)* | **Context Precision@5 turun** (`0.4347` → `0.2434`) karena ayat tetangga mengisi slot Top-K jika dihitung sebagai dokumen terpisah; namun **menjaga konteks berurutan** tetap terbawa ke prompt LLM. | **Meningkatkan kelengkapan tafsir**: Mengurangi risiko AI salah menyimpulkan hukum hanya dari satu ayat yang sebenarnya dijelaskan atau dikecualikan oleh ayat berikutnya. Ideal diterapkan **setelah** retrieval (expand context saat *fetch*, bukan saat *ranking*). |
| **3. Hybrid Search (FTS5 + Sinonim/Semantic Embedding)** *(rekomendasi berikutnya)* | Diproyeksikan mengangkat kasus *semantic gap* (seperti *pinjol/bunga bank* → *riba*) sehingga **Context Recall@5** naik melewati `0.75`. | **Menghilangkan frustrasi "gagal paham"**: Pengguna awam yang tidak hafal istilah fikih/Arab tetap mendapatkan dalil yang tepat dan relevan. |

---

## 4. Langkah Praktis Selanjutnya (Prioritas Implementasi)

1. **Tambahkan Ringkasan Eksekutif (2–3 kalimat) di awal `SYSTEM_PROMPT_ID`**: Mempertahankan kedalaman 8–12 paragraf untuk pembaca serius tanpa mengorbankan kenyamanan pengguna cepat.
2. **Post-Retrieval Context Expansion**: Tetap lakukan *ranking* FTS5 per-ayat agar **Context Precision** tinggi, lalu sertakan ayat `v-1` dan `v+1` sebagai konteks pendukung saat memanggil `get_quran_verse` untuk topik fikih/tafsir.
3. **Tambahkan Kamus Sinonim / Query Expansion Islami** (mis. *pinjol/bunga* → *riba*, *wudhu/bersuci* → *basuhlah wajahmu/taharah*) di layer pencarian sebelum FTS5, atau tambahkan *vector reranker* ringan.
4. **Jadikan `python -m app.eval.runner` bagian dari CI** bersama `pytest tests/test_guardrails.py tests/test_eval.py` agar setiap perubahan prompt atau query retrieval langsung terukur dampaknya.
