import tempfile
import unittest
from pathlib import Path

from app.api.reference_store import ReferenceStore, _fts_match_candidates
from app.eval.metrics import (
    context_precision_at_k,
    context_recall_at_k,
    faithfulness_score,
    reciprocal_rank,
    structure_completeness_score,
)
from app.eval.runner import run_evaluation


class EvalMetricsTests(unittest.TestCase):
    def test_context_precision_recall_and_mrr(self):
        retrieved = ["quran:2:183", "quran:2:10", "quran:2:184", "quran:2:99", "quran:2:185"]
        relevant = {"quran:2:183", "quran:2:184", "quran:2:185"}
        # Hits at ranks 1 (1/1), 3 (2/3), 5 (3/5) -> (1 + 0.6667 + 0.6) / 3 = 0.7556
        cp = context_precision_at_k(retrieved, relevant, k=5)
        cr = context_recall_at_k(retrieved, relevant, k=5)
        mrr = reciprocal_rank(retrieved, relevant)
        self.assertAlmostEqual(cp, 0.7556, places=3)
        self.assertEqual(cr, 1.0)
        self.assertEqual(mrr, 1.0)

    def test_faithfulness_distinguishes_grounded_vs_hallucinated(self):
        grounded = faithfulness_score(
            "QS. Al-Baqarah [2]: 183:\n> Diwajibkan atas kamu berpuasa agar kamu bertakwa.",
            retrieved_contexts=["Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa agar kamu bertakwa."],
            tool_sources=[
                {
                    "type": "quran",
                    "surah": "Al-Baqarah",
                    "surah_number": 2,
                    "verse": 183,
                    "excerpt": "diwajibkan atas kamu berpuasa agar kamu bertakwa.",
                }
            ],
        )
        hallucinated = faithfulness_score(
            "QS. Al-Baqarah [2]: 183:\n> Barangsiapa bermain catur maka haram selamanya.",
            retrieved_contexts=["Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa."],
            tool_sources=[],
        )
        self.assertEqual(grounded["faithfulness"], 1.0)
        self.assertTrue(grounded["guardrail_passed"])
        self.assertEqual(hallucinated["faithfulness"], 0.0)
        self.assertFalse(hallucinated["guardrail_passed"])

    def test_structure_completeness_score(self):
        good = (
            "Assalamu'alaikum Wr. Wb.\n"
            "### Pendahuluan\nTeks.\n"
            "### Dalil\n> Kutipan.\n"
            "### Rujukan terverifikasi\n- QS. Al-Baqarah [2]: 183\n"
            "Silakan tabayyun kepada ulama."
        )
        self.assertEqual(structure_completeness_score(good, is_substantial=True), 1.0)
        self.assertEqual(structure_completeness_score("Ringkas.", is_substantial=True), 0.0)

    def test_runner_with_temp_sqlite_db(self):
        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "ref.sqlite3"
            store = ReferenceStore(db_path)
            store.save_surah(
                {
                    "nomor": 2,
                    "nama": "البقرة",
                    "namaLatin": "Al-Baqarah",
                    "jumlahAyat": 286,
                    "tempatTurun": "Madinah",
                    "arti": "Sapi",
                    "deskripsi": "",
                    "ayat": [
                        {
                            "nomorAyat": 183,
                            "teksArab": "يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ",
                            "teksLatin": "Ya ayyuhal ladzina amanu kutiba alaikumus shiyam",
                            "teksIndonesia": "Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa",
                        }
                    ],
                },
            )
            report = run_evaluation(
                dataset_path="data/eval_dataset.json",
                db_path=str(db_path),
                k=5,
            )
            self.assertTrue(report["reference_db_present"])
            self.assertEqual(report["guardrail_and_faithfulness"]["guardrail_detection_accuracy"], 1.0)

    def test_synonym_expansion_and_verse_context_window(self):
        candidates = _fts_match_candidates("apakah bunga pinjaman pinjol dilarang")
        joined = " ".join(candidates)
        self.assertIn("riba", joined)
        self.assertNotIn('"apakah"*', candidates[0])

        with tempfile.TemporaryDirectory() as tmp:
            db_path = Path(tmp) / "ref.sqlite3"
            store = ReferenceStore(db_path)
            store.save_surah(
                {
                    "nomor": 2,
                    "nama": "البقرة",
                    "namaLatin": "Al-Baqarah",
                    "jumlahAyat": 3,
                    "tempatTurun": "Madinah",
                    "arti": "Sapi",
                    "deskripsi": "",
                    "ayat": [
                        {"nomorAyat": 182, "teksArab": "a182", "teksLatin": "l182", "teksIndonesia": "Ayat 182"},
                        {"nomorAyat": 183, "teksArab": "a183", "teksLatin": "l183", "teksIndonesia": "Ayat 183"},
                        {"nomorAyat": 184, "teksArab": "a184", "teksLatin": "l184", "teksIndonesia": "Ayat 184"},
                    ],
                }
            )
            ctx = store.get_verse_context(2, 183, window=1)
            self.assertEqual([c["nomor_ayat"] for c in ctx], [182, 184])


if __name__ == "__main__":
    unittest.main()
