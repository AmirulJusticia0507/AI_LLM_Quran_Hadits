"""Deterministic RAG evaluation metrics: Context Precision, Context Recall, Faithfulness, and Structure."""

from __future__ import annotations

import re
from typing import Any

from app.llm.guardrails import (
    _meaningful_tokens,
    evaluate_response_guardrails,
)


def context_precision_at_k(
    retrieved_ids: list[str],
    relevant_ids: set[str],
    k: int = 5,
) -> float:
    """Compute Average Precision@K for retrieved context IDs against relevant IDs."""
    if not relevant_ids or not retrieved_ids or k <= 0:
        return 0.0
    top_k = retrieved_ids[:k]
    hits = 0
    precision_sum = 0.0
    for idx, doc_id in enumerate(top_k, start=1):
        if doc_id in relevant_ids:
            hits += 1
            precision_sum += hits / idx
    if hits == 0:
        return 0.0
    return precision_sum / min(len(relevant_ids), k)


def context_recall_at_k(
    retrieved_ids: list[str],
    relevant_ids: set[str],
    k: int = 5,
) -> float:
    """Compute fraction of relevant IDs present in top-K retrieved contexts."""
    if not relevant_ids:
        return 1.0
    if not retrieved_ids or k <= 0:
        return 0.0
    top_k = set(retrieved_ids[:k])
    return len(top_k & relevant_ids) / len(relevant_ids)


def reciprocal_rank(retrieved_ids: list[str], relevant_ids: set[str]) -> float:
    """Compute Reciprocal Rank (1/rank of first relevant result)."""
    for idx, doc_id in enumerate(retrieved_ids, start=1):
        if doc_id in relevant_ids:
            return 1.0 / idx
    return 0.0


def faithfulness_score(
    answer: str,
    retrieved_contexts: list[str],
    tool_sources: list[dict[str, Any]] | None = None,
    language: str = "id",
) -> dict[str, Any]:
    """Evaluate how faithfully an answer is grounded in retrieved contexts and tool sources."""
    guardrail = evaluate_response_guardrails(answer, sources=tool_sources, language=language)
    total_citations = len(guardrail.quran_citations) + len(guardrail.hadith_citations)

    if not guardrail.passed and any(
        v.code == "unverified_dalil_without_sources" for v in guardrail.violations
    ):
        citation_grounding = 0.0
    elif total_citations > 0:
        verified_count = max(0, total_citations - len(guardrail.unverified_citations))
        citation_grounding = verified_count / total_citations
    else:
        citation_grounding = 1.0

    # Lexical grounding of substantial sentences / blockquotes against retrieved contexts
    context_tokens: set[str] = set()
    for ctx in retrieved_contexts:
        context_tokens |= _meaningful_tokens(ctx)
    for src in tool_sources or []:
        context_tokens |= _meaningful_tokens(str(src.get("excerpt") or ""))

    quote_lines = [
        line.lstrip(">").strip()
        for line in (answer or "").splitlines()
        if line.strip().startswith(">")
    ]
    if quote_lines and context_tokens:
        supported_quotes = 0
        for q_line in quote_lines:
            q_tokens = _meaningful_tokens(q_line)
            if not q_tokens:
                supported_quotes += 1
                continue
            overlap = len(q_tokens & context_tokens) / len(q_tokens)
            if overlap >= 0.35:
                supported_quotes += 1
        quote_grounding = supported_quotes / len(quote_lines)
    elif quote_lines and not context_tokens:
        quote_grounding = 0.0
    else:
        quote_grounding = 1.0

    truncation_penalty = 0.15 if guardrail.truncated_quotes else 0.0
    combined = max(0.0, min(1.0, (0.6 * citation_grounding + 0.4 * quote_grounding) - truncation_penalty))

    return {
        "faithfulness": round(combined, 4),
        "citation_grounding": round(citation_grounding, 4),
        "quote_grounding": round(quote_grounding, 4),
        "guardrail_passed": guardrail.passed,
        "guardrail": guardrail.to_dict(),
    }


def structure_completeness_score(answer: str, is_substantial: bool = True) -> float:
    """Measure adherence to the Islamic scholarly response structure in prompt.py."""
    if not is_substantial:
        return 1.0 if (answer or "").strip() else 0.0
    text = answer or ""
    checks = [
        bool(re.search(r"assalamu'?alaikum", text, re.IGNORECASE)),
        len(re.findall(r"^#{2,3}\s+", text, re.MULTILINE)) >= 3,
        ">" in text,
        bool(re.search(r"rujukan terverifikasi|verified references", text, re.IGNORECASE)),
        bool(re.search(r"tabayyun|ulama|scholars", text, re.IGNORECASE)),
    ]
    return round(sum(checks) / len(checks), 4)
