"""Runtime and evaluation guardrails for hallucination, unverified citations, and quote truncation."""

from __future__ import annotations

from dataclasses import dataclass, field
import re
from typing import Any


_STOPWORDS_ID = {
    "yang", "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "adalah",
    "ini", "itu", "atau", "tidak", "akan", "dalam", "oleh", "karena", "jika",
    "sebagai", "bahwa", "agar", "juga", "telah", "dapat", "mereka", "kami",
    "kita", "anda", "saya", "dia", "nya", "pun", "lah", "apa", "siapa",
    "sesungguhnya", "allah", "rasulullah", "nabi", "bersabda", "berfirman",
}

_KITAB_ALIASES = {
    "bukhari": "bukhari",
    "al-bukhari": "bukhari",
    "muslim": "muslim",
    "abu dawud": "abu-dawud",
    "abu-dawud": "abu-dawud",
    "abu daud": "abu-dawud",
    "tirmidzi": "tirmidzi",
    "at-tirmidzi": "tirmidzi",
    "nasai": "nasai",
    "an-nasai": "nasai",
    "nasa'i": "nasai",
    "an-nasa'i": "nasai",
    "ibnu majah": "ibnu-majah",
    "ibnu-majah": "ibnu-majah",
    "ahmad": "ahmad",
    "malik": "malik",
    "darimi": "darimi",
    "ad-darimi": "darimi",
    "riyadhus shalihin": "riyadhus-shalihin",
    "arbain nawawi": "arbain-nawawi",
    "bulughul maram": "bulughul-maram",
    "musnad syafii": "musnad-syafii",
}

_QURAN_CITATION_RE = re.compile(
    r"(?:QS\.?|Q\.S\.?)\s*"
    r"(?:"
    r"(?P<surah_name>[A-Za-z'\-\s]{2,35}?)\s*(?:\[(?P<surah_num_bracket>\d{1,3})\])?\s*:\s*(?P<verse_a>\d{1,3})"
    r"|"
    r"(?P<surah_num_direct>\d{1,3})\s*:\s*(?P<verse_b>\d{1,3})"
    r")",
    re.IGNORECASE,
)

_HADITH_CITATION_RE = re.compile(
    r"(?:HR\.?|H\.R\.?|hadits\s+riwayat)\s+"
    r"(?P<kitab>[A-Za-z'\-\s]{3,30}?)\s+"
    r"(?:No\.?|Nomor|no\.?|#)\s*(?P<number>\d{1,6})",
    re.IGNORECASE,
)

_DALIL_CLAIM_RE = re.compile(
    r"\b(?:QS\.?|Q\.S\.?|HR\.?|H\.R\.?|hadits riwayat)\b",
    re.IGNORECASE,
)


def _norm(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def normalize_kitab_name(raw_kitab: str) -> str:
    cleaned = _norm(raw_kitab)
    if cleaned in _KITAB_ALIASES:
        return _KITAB_ALIASES[cleaned]
    for alias, slug in _KITAB_ALIASES.items():
        if alias in cleaned:
            return slug
    return cleaned.replace(" ", "-")


def extract_quran_citations(text: str) -> list[dict[str, Any]]:
    """Extract structured Qur'an citations (surah name/number and verse) from text."""
    citations: list[dict[str, Any]] = []
    seen: set[tuple[str | None, int | None, int]] = set()
    for match in _QURAN_CITATION_RE.finditer(text or ""):
        surah_num_raw = match.group("surah_num_bracket") or match.group("surah_num_direct")
        surah_num = int(surah_num_raw) if surah_num_raw else None
        surah_name = (match.group("surah_name") or "").strip() or None
        verse_raw = match.group("verse_a") or match.group("verse_b")
        verse = int(verse_raw)
        key = (_norm(surah_name or ""), surah_num, verse)
        if key in seen:
            continue
        seen.add(key)
        citations.append(
            {
                "raw": match.group(0).strip(),
                "surah_name": surah_name,
                "surah_number": surah_num,
                "verse": verse,
            }
        )
    return citations


def extract_hadith_citations(text: str) -> list[dict[str, Any]]:
    """Extract structured Hadith citations (kitab slug and number) from text."""
    citations: list[dict[str, Any]] = []
    seen: set[tuple[str, int]] = set()
    for match in _HADITH_CITATION_RE.finditer(text or ""):
        kitab_raw = match.group("kitab").strip()
        kitab = normalize_kitab_name(kitab_raw)
        number = int(match.group("number"))
        key = (kitab, number)
        if key in seen:
            continue
        seen.add(key)
        citations.append(
            {
                "raw": match.group(0).strip(),
                "kitab_raw": kitab_raw,
                "kitab": kitab,
                "number": number,
            }
        )
    return citations


def detect_blockquote_truncation(text: str) -> list[str]:
    """Detect ellipsis or truncation markers inside scriptural blockquotes."""
    warnings: list[str] = []
    for line in (text or "").splitlines():
        stripped = line.strip()
        if not stripped.startswith(">"):
            continue
        content = stripped.lstrip(">").strip()
        if re.search(r"(\.\.\.|…|\bdst\.?\b|sebagian hadits)", content, re.IGNORECASE):
            warnings.append(content[:120])
    return warnings


def _meaningful_tokens(text: str) -> set[str]:
    tokens = {tok for tok in _norm(text).split() if len(tok) >= 4}
    return tokens - _STOPWORDS_ID


def _citation_matches_quran_source(citation: dict[str, Any], source: dict[str, Any]) -> bool:
    if source.get("type") != "quran":
        return False
    if int(source.get("verse") or -1) != citation["verse"]:
        return False
    if citation["surah_number"] is not None:
        return int(source.get("surah_number") or -1) == citation["surah_number"]
    if citation["surah_name"]:
        return _norm(citation["surah_name"]) == _norm(str(source.get("surah") or ""))
    return False


def _citation_matches_hadith_source(citation: dict[str, Any], source: dict[str, Any]) -> bool:
    if source.get("type") != "hadith":
        return False
    if int(source.get("number") or -1) != citation["number"]:
        return False
    return normalize_kitab_name(str(source.get("kitab") or "")) == citation["kitab"]


@dataclass
class GuardrailViolation:
    code: str
    severity: str  # "blocking" | "warning"
    message: str
    detail: dict[str, Any] = field(default_factory=dict)


@dataclass
class GuardrailResult:
    passed: bool
    risk_score: float
    violations: list[GuardrailViolation] = field(default_factory=list)
    quran_citations: list[dict[str, Any]] = field(default_factory=list)
    hadith_citations: list[dict[str, Any]] = field(default_factory=list)
    unverified_citations: list[str] = field(default_factory=list)
    truncated_quotes: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "passed": self.passed,
            "risk_score": round(self.risk_score, 4),
            "violations": [
                {
                    "code": v.code,
                    "severity": v.severity,
                    "message": v.message,
                    "detail": v.detail,
                }
                for v in self.violations
            ],
            "quran_citations_count": len(self.quran_citations),
            "hadith_citations_count": len(self.hadith_citations),
            "unverified_citations": self.unverified_citations,
            "truncated_quotes_count": len(self.truncated_quotes),
        }


def safe_refusal_message(language: str = "id") -> str:
    if str(language).lower().startswith("en"):
        return (
            "Sorry, I cannot present citation claims because verified references "
            "could not be retrieved from the tools. Please try a more specific "
            "question or browse the Qur'an and Hadith collections directly."
        )
    return (
        "Maaf, saya tidak dapat menampilkan klaim dalil karena sumber "
        "terverifikasi belum berhasil diperoleh. Silakan coba pertanyaan yang "
        "lebih spesifik atau buka koleksi Al-Qur'an dan Hadits."
    )


def evaluate_response_guardrails(
    answer: str,
    sources: list[dict[str, Any]] | None = None,
    language: str = "id",
) -> GuardrailResult:
    """Validate an LLM answer against retrieved tool sources and anti-hallucination rules."""
    text = answer or ""
    verified_sources = sources or []
    violations: list[GuardrailViolation] = []

    claims_dalil = bool(_DALIL_CLAIM_RE.search(text))
    quran_citations = extract_quran_citations(text)
    hadith_citations = extract_hadith_citations(text)
    truncated_quotes = detect_blockquote_truncation(text)
    unverified_citations: list[str] = []

    if claims_dalil and not verified_sources:
        violations.append(
            GuardrailViolation(
                code="unverified_dalil_without_sources",
                severity="blocking",
                message="Jawaban mengklaim dalil tanpa ada tool source terverifikasi.",
            )
        )
    else:
        for q_cit in quran_citations:
            if not any(_citation_matches_quran_source(q_cit, s) for s in verified_sources):
                unverified_citations.append(q_cit["raw"])
        for h_cit in hadith_citations:
            if not any(_citation_matches_hadith_source(h_cit, s) for s in verified_sources):
                unverified_citations.append(h_cit["raw"])

        if unverified_citations:
            violations.append(
                GuardrailViolation(
                    code="unverified_specific_citation",
                    severity="blocking",
                    message="Terdapat rujukan dalil yang tidak cocok dengan hasil tool.",
                    detail={"unverified": unverified_citations},
                )
            )

    if truncated_quotes:
        violations.append(
            GuardrailViolation(
                code="truncated_scripture_quote",
                severity="warning",
                message="Terdeteksi pemotongan kutipan dalil dengan elipsis/dst di dalam blockquote.",
                detail={"quotes": truncated_quotes},
            )
        )

    # Check lexical grounding between retrieved source excerpts and the answer.
    answer_tokens = _meaningful_tokens(text)
    low_overlap_sources: list[str] = []
    for src in verified_sources:
        excerpt = str(src.get("excerpt") or "")
        excerpt_tokens = _meaningful_tokens(excerpt)
        if len(excerpt_tokens) >= 4:
            overlap = len(answer_tokens & excerpt_tokens) / len(excerpt_tokens)
            if overlap < 0.15:
                label = (
                    f"QS. {src.get('surah_number')}:{src.get('verse')}"
                    if src.get("type") == "quran"
                    else f"HR. {src.get('kitab')} No. {src.get('number')}"
                )
                low_overlap_sources.append(label)

    if low_overlap_sources:
        violations.append(
            GuardrailViolation(
                code="low_source_overlap",
                severity="warning",
                message="Teks jawaban memiliki kecocokan kata yang rendah dengan excerpt sumber.",
                detail={"sources": low_overlap_sources},
            )
        )

    blocking_count = sum(1 for v in violations if v.severity == "blocking")
    warning_count = sum(1 for v in violations if v.severity == "warning")
    risk_score = min(1.0, blocking_count * 0.7 + warning_count * 0.2)

    return GuardrailResult(
        passed=blocking_count == 0,
        risk_score=risk_score,
        violations=violations,
        quran_citations=quran_citations,
        hadith_citations=hadith_citations,
        unverified_citations=unverified_citations,
        truncated_quotes=truncated_quotes,
    )
