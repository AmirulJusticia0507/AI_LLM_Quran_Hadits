# Prioritas Berbasis Dampak (RICE & Value vs. Effort) — Al-Hikmah AI

Dokumen ini menjadi panduan pengambilan keputusan produk dan rekayasa pada proyek **Al-Hikmah AI** agar pengembangan fokus pada **dampak nyata bagi pengguna**, sekaligus melatih disiplin **menolak fitur yang hanya terlihat "keren secara teknis"** tetapi membebani kompleksitas, biaya, atau latensi.

---

## 1. Kerangka Penilaian (RICE Score)

$$\text{RICE} = \frac{\text{Reach} \times \text{Impact} \times \text{Confidence}}{\text{Effort}}$$

- **Reach (1–10):** Seberapa banyak pengguna yang merasakan langsung dalam 1 bulan (10 = seluruh pengguna chat/web).
- **Impact (0.25 / 0.5 / 1 / 2 / 3):** Seberapa besar perubahan pengalaman pengguna (*3 = menyelamatkan fitur inti / mengubah kegagalan jadi berhasil*).
- **Confidence (0.5 / 0.8 / 1.0):** Seberapa yakin kita terhadap estimasi dampak (berdasarkan data UAT & hasil `app/eval/runner.py`).
- **Effort (person-weeks, 0.25 – 8):** Estimasi waktu implementasi, pengujian, dan pemeliharaan berkelanjutan.

---

## 2. Matriks Prioritas Fitur & Inisiatif Proyek

| Inisiatif / Fitur | Sumber | Reach | Impact | Conf. | Effort (pw) | Skor RICE | Keputusan |
| --- | --- | :---: | :---: | :---: | :---: | :---: | --- |
| **Perbaiki K-01 & K-02 UAT** (hapus fallback `localhost:8000` di client, batasi polling health) | `docs/uat-report-2026-11.md` | 10 | 3.0 | 1.0 | 0.5 | **60.0** | **Kerjakan Sekarang (P0)** |
| **Ringkasan 2–3 kalimat (TL;DR) di awal jawaban AI** | `app/llm/prompt.py` | 9 | 2.0 | 0.8 | 0.25 | **57.6** | **Kerjakan Sekarang (P0)** |
| **Tombol Feedback 👍/👎 pada jawaban AI** | `TODO_AlHikmahAI.md` | 8 | 1.5 | 0.8 | 0.5 | **19.2** | **Prioritas Berikutnya (P1)** |
| **Perluas kamus sinonim Islami FTS5** | `app/api/reference_store.py` | 8 | 1.5 | 0.9 | 0.75 | **14.4** | **Prioritas Berikutnya (P1)** |
| **Paritas tool & streaming pada `OllamaLLM`** | `app/llm/ollama.py` | 4 | 2.0 | 0.9 | 1.0 | **7.2** | **Jadwalkan (P2)** |
| **LLM-as-a-Judge real-time di setiap request chat** | Ide AI | 9 | 0.5 | 0.6 | 2.0 | **1.35** | **TOLAK (Runtime)** |
| **Migrasi ke Vector DB eksternal (Pinecone/Chroma)** | `TODO_AlHikmahAI.md` | 7 | 1.0 | 0.6 | 4.0 | **1.05** | **TOLAK (Saat Ini)** |
| **API Versioning `/api/v1/` & pemecahan microservice** | `TODO_AlHikmahAI.md` | 2 | 0.25 | 0.5 | 2.0 | **0.13** | **TOLAK** |
| **Fine-tuning model LLM Islami sendiri (LoRA/GPU)** | Ide AI | 5 | 0.5 | 0.4 | 8.0 | **0.13** | **TOLAK** |

---

## 3. Fitur yang Ditolak & Alasan Trade-off

### 1. Migrasi ke Vector Database Eksternal (Pinecone / ChromaDB)
- **Mengapa terlihat "keren secara teknis":** Menggunakan *vector embeddings* dan *semantic search* terdengar seperti standar emas RAG modern.
- **Alasan penolakan (Trade-off):**
  - Proyek sudah memiliki `data/reference.sqlite3` (173 MB) dengan SQLite FTS5 yang berjalan **lokal, gratis (\$0/bulan), tanpa network hop (<5 ms)**.
  - Menambah Pinecone/Chroma berarti menambah biaya infrastruktur, RAM server, proses sinkronisasi indeks setiap ada update kitab, serta *embedding API latency*.
  - Penambahan stopword filtering + sinonim Islami di `app/api/reference_store.py` sudah menaikkan `raw_query` **Context Precision@5 dari 0.1109 → 0.3229** dan **MRR dari 0.1250 → 0.5000** tanpa infrastruktur baru.
- **Kapan keputusan ini ditinjau ulang:** Jika nanti korpus kitab tafsir/fiqih bertambah >100.000 dokumen dan kamus sinonim FTS5 tidak lagi mampu menjaga `Context Recall@5 >= 0.50`.

### 2. LLM-as-a-Judge Real-Time di Jalur Chat Pengguna
- **Mengapa terlihat "keren secara teknis":** Memakai model LLM kedua untuk mengaudit jawaban LLM pertama sebelum tampil ke pengguna.
- **Alasan penolakan (Trade-off):**
  - Menggandakan biaya token dan menambah latensi **2–4 detik** sebelum user mendapat jawaban (*Time-To-Complete* memburuk, menurunkan kepuasan user).
  - Guardrails deterministik di `app/llm/guardrails.py` sudah mendeteksi kutipan fiktif (`QS.`/`HR.`) dan pemotongan teks dalam **<1 ms** dengan akurasi **100%** pada suite uji.
  - LLM-as-a-Judge hanya masuk akal untuk **evaluasi offline/CI** (`app/eval/`), bukan di jalur *hot-path* pengguna.

### 3. Fine-Tuning Model LLM Sendiri (LoRA / Self-Hosted GPU)
- **Mengapa terlihat "keren secara teknis":** Melatih model khusus Al-Qur'an & Hadits terdengar prestisius.
- **Alasan penolakan (Trade-off):**
  - *Fine-tuning* tidak mencegah halusinasi lafaz Arab atau nomor hadits — model tetap bisa mengarang ayat dari memori parametrik.
  - Biaya GPU hosting jauh lebih mahal dibanding memakai Gemini/GripHub Router + *tool-calling* wajib ke database terverifikasi.
  - Perbaikan prompt (`app/llm/prompt.py`) dan *retrieval* memberi dampak jauh lebih besar dengan effort hitungan jam, bukan minggu.

### 4. API Versioning (`/api/v1/`) & Refactor Arsitektur Sebelum Product-Market Fit
- **Mengapa terlihat "keren secara teknis":** Mengikuti standar *enterprise API governance*.
- **Alasan penolakan (Trade-off):**
  - Aplikasi masih memiliki satu klien utama (`frontend/` Next.js + `mobile/`) yang dikelola di repositori yang sama.
  - Mengubah seluruh endpoint `/api/...` ke `/api/v1/...` berisiko memutus route proxy frontend yang sudah berjalan tanpa menambah nilai apa pun bagi pengguna yang sekadar ingin bertanya tentang puasa atau shalat.

---

## 4. Aturan Praktis Sebelum Menambah Fitur Baru ("Checklist Penolakan")

Sebelum menerima fitur baru ke sprint, ajukan 3 pertanyaan wajib:
1. **Masalah pengguna mana yang terukur membaik?** (Jika jawabannya *"agar arsitekturnya lebih modern"* → **Tolak/Tunda**).
2. **Apakah versi sederhana (tanpa infra baru) bisa memberi 80% dampak dengan 20% effort?** (Contoh: sinonim FTS5 vs Vector DB).
3. **Apakah fitur ini justru memperburuk metrik inti pengguna?** (Latensi lebih lambat, biaya lebih tinggi, atau UI lebih rumit).
