import unittest

from app.llm.guardrails import (
    evaluate_response_guardrails,
    extract_hadith_citations,
    extract_quran_citations,
    safe_refusal_message,
)


class GuardrailsTests(unittest.TestCase):
    def test_extracts_quran_and_hadith_citations(self):
        text = (
            "Dalilnya adalah QS. Al-Baqarah [2]: 183, QS. 3:130, "
            "serta HR. Bukhari No. 1 dan H.R. Abu Dawud no. 45."
        )
        q = extract_quran_citations(text)
        h = extract_hadith_citations(text)
        self.assertEqual(len(q), 2)
        self.assertEqual((q[0]["surah_number"], q[0]["verse"]), (2, 183))
        self.assertEqual((q[1]["surah_number"], q[1]["verse"]), (3, 130))
        self.assertEqual(len(h), 2)
        self.assertEqual((h[0]["kitab"], h[0]["number"]), ("bukhari", 1))
        self.assertEqual((h[1]["kitab"], h[1]["number"]), ("abu-dawud", 45))

    def test_blocks_dalil_claims_without_sources(self):
        answer = "Berdasarkan HR. Bukhari No. 1234, setiap amal tergantung niat."
        result = evaluate_response_guardrails(answer, sources=[])
        self.assertFalse(result.passed)
        self.assertEqual(result.violations[0].code, "unverified_dalil_without_sources")
        self.assertGreaterEqual(result.risk_score, 0.7)

    def test_blocks_partial_hallucination_when_second_citation_not_in_sources(self):
        answer = (
            "QS. Al-Baqarah [2]: 183 mewajibkan puasa.\n"
            "> Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa.\n"
            "Juga HR. Bukhari No. 999999 yang tidak pernah diambil dari tool."
        )
        sources = [
            {
                "type": "quran",
                "surah": "Al-Baqarah",
                "surah_number": 2,
                "verse": 183,
                "excerpt": "Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa",
            }
        ]
        result = evaluate_response_guardrails(answer, sources=sources)
        self.assertFalse(result.passed)
        self.assertIn("HR. Bukhari No. 999999", result.unverified_citations)

    def test_passes_when_all_citations_and_excerpt_match_sources(self):
        answer = (
            "Assalamu'alaikum Wr. Wb.\n"
            "QS. Al-Baqarah [2]: 183:\n"
            "> Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa agar bertakwa.\n"
            "### Rujukan terverifikasi\n"
            "- QS. Al-Baqarah [2]: 183"
        )
        sources = [
            {
                "type": "quran",
                "surah": "Al-Baqarah",
                "surah_number": 2,
                "verse": 183,
                "excerpt": "Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa agar bertakwa.",
            }
        ]
        result = evaluate_response_guardrails(answer, sources=sources)
        self.assertTrue(result.passed)
        self.assertEqual(result.risk_score, 0.0)

    def test_warns_on_truncated_blockquote_and_safe_refusal_language(self):
        answer = (
            "HR. Bukhari No. 1:\n"
            "> Sesungguhnya setiap amal tergantung niatnya..."
        )
        sources = [
            {
                "type": "hadith",
                "kitab": "bukhari",
                "number": 1,
                "excerpt": "Sesungguhnya setiap amal tergantung niatnya dan setiap orang memperoleh sesuai niatnya.",
            }
        ]
        result = evaluate_response_guardrails(answer, sources=sources)
        self.assertTrue(result.passed)
        self.assertTrue(any(v.code == "truncated_scripture_quote" for v in result.violations))
        self.assertIn("verified references", safe_refusal_message("en"))


if __name__ == "__main__":
    unittest.main()
