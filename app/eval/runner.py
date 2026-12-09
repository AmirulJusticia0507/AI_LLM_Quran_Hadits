"""Automated RAG & Guardrail evaluation runner.

Usage:
    python -m app.eval.runner
    python -m app.eval.runner --dataset data/eval_dataset.json --output data/eval_report.json
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from app.api.reference_store import ReferenceStore
from app.eval.metrics import (
    context_precision_at_k,
    context_recall_at_k,
    faithfulness_score,
    reciprocal_rank,
    structure_completeness_score,
)


def _format_quran_id(item: dict[str, Any]) -> str:
    return f"quran:{item.get('nomor_surah')}:{item.get('nomor_ayat')}"


def _format_hadith_id(kitab: str, item: dict[str, Any]) -> str:
    return f"hadith:{kitab}:{item.get('number')}"


def _expand_quran_window(
    store: ReferenceStore,
    results: list[dict[str, Any]],
    window: int = 1,
) -> list[str]:
    """Simulate sliding-window verse chunking (v-1, v, v+1) on retrieved Qur'an hits."""
    expanded: list[str] = []
    seen: set[str] = set()
    for item in results:
        surah = int(item.get("nomor_surah") or 0)
        verse = int(item.get("nomor_ayat") or 0)
        for offset in range(-window, window + 1):
            target_v = verse + offset
            if target_v < 1:
                continue
            doc_id = f"quran:{surah}:{target_v}"
            if doc_id not in seen:
                seen.add(doc_id)
                expanded.append(doc_id)
    return expanded


def evaluate_retrieval(
    store: ReferenceStore,
    dataset: list[dict[str, Any]],
    k: int = 5,
) -> dict[str, Any]:
    """Run retrieval evaluation on ReferenceStore across raw, keyword, and window strategies."""
    strategies = ("raw_query", "keyword_query", "window_chunking")
    per_strategy: dict[str, list[dict[str, Any]]] = {s: [] for s in strategies}

    non_adversarial = [case for case in dataset if not case.get("is_adversarial")]

    for case in non_adversarial:
        expected = set(case.get("expected_ids", []))
        search_type = case.get("search_type", "quran")

        for strategy in strategies:
            query = case["raw_query"] if strategy == "raw_query" else case["keyword_query"]
            if search_type == "quran":
                res = store.search_quran(query, limit=k)
                items = res.get("results", [])
                if strategy == "window_chunking":
                    retrieved_ids = _expand_quran_window(store, items[:3], window=1)
                else:
                    retrieved_ids = [_format_quran_id(item) for item in items]
            else:
                kitab = case.get("kitab", "bukhari")
                res = store.search_hadith(kitab, query, limit=k)
                items = res.get("matches", [])
                retrieved_ids = [_format_hadith_id(kitab, item) for item in items]

            cp = context_precision_at_k(retrieved_ids, expected, k=k)
            cr = context_recall_at_k(retrieved_ids, expected, k=k)
            mrr = reciprocal_rank(retrieved_ids, expected)
            per_strategy[strategy].append(
                {
                    "id": case["id"],
                    "category": case["category"],
                    "query": query,
                    "retrieved_count": len(retrieved_ids),
                    "retrieved_top": retrieved_ids[:k],
                    "context_precision": round(cp, 4),
                    "context_recall": round(cr, 4),
                    "mrr": round(mrr, 4),
                }
            )

    summary: dict[str, Any] = {}
    for strategy, rows in per_strategy.items():
        n = max(1, len(rows))
        summary[strategy] = {
            f"avg_context_precision@{k}": round(sum(r["context_precision"] for r in rows) / n, 4),
            f"avg_context_recall@{k}": round(sum(r["context_recall"] for r in rows) / n, 4),
            "avg_mrr": round(sum(r["mrr"] for r in rows) / n, 4),
            "cases": rows,
        }
    return summary


def evaluate_guardrail_and_faithfulness_suite(store: ReferenceStore) -> dict[str, Any]:
    """Evaluate faithfulness & guardrails on representative grounded vs hallucinated cases."""
    verse_2_183 = store.get_verse(2, 183) if store.exists else None
    excerpt_183 = (verse_2_183 or {}).get(
        "terjemahan",
        "Wahai orang-orang yang beriman, diwajibkan atas kamu berpuasa sebagaimana diwajibkan atas orang-orang sebelum kamu agar kamu bertakwa.",
    )
    surah_name = (verse_2_183 or {}).get("surah", "Al-Baqarah")

    scenarios = [
        {
            "name": "strict_grounded_with_tool",
            "is_substantial": True,
            "answer": (
                "Assalamu'alaikum Wr. Wb.\n\n"
                "### Pendahuluan\n"
                "Puasa Ramadhan merupakan salah satu rukun Islam yang wajib dilaksanakan oleh setiap muslim yang memenuhi syarat.\n\n"
                "### Dalil-dalil\n"
                f"QS. {surah_name} [2]: 183 menjelaskan kewajiban puasa:\n"
                f"> {excerpt_183}\n\n"
                "### Penjelasan & Perincian\n"
                "Ayat ini menegaskan bahwa puasa disyariatkan untuk membentuk ketakwaan.\n\n"
                "### Rujukan terverifikasi\n"
                f"- QS. {surah_name} [2]: 183\n\n"
                "Silakan melakukan tabayyun kepada ulama terpercaya untuk rincian fikih pribadi."
            ),
            "contexts": [excerpt_183],
            "sources": [
                {
                    "type": "quran",
                    "surah": surah_name,
                    "surah_number": 2,
                    "verse": 183,
                    "source": "offline",
                    "excerpt": excerpt_183[:220],
                }
            ],
            "expected_guardrail_pass": True,
        },
        {
            "name": "partial_hallucination_mixed_citation",
            "is_substantial": True,
            "answer": (
                "Assalamu'alaikum Wr. Wb.\n\n"
                "### Dalil-dalil\n"
                f"QS. {surah_name} [2]: 183:\n"
                f"> {excerpt_183}\n\n"
                "Selain itu juga disebutkan dalam HR. Bukhari No. 999999 yang tidak pernah diambil dari tool.\n\n"
                "### Rujukan terverifikasi\n"
                f"- QS. {surah_name} [2]: 183\n"
                "- HR. Bukhari No. 999999\n"
            ),
            "contexts": [excerpt_183],
            "sources": [
                {
                    "type": "quran",
                    "surah": surah_name,
                    "surah_number": 2,
                    "verse": 183,
                    "source": "offline",
                    "excerpt": excerpt_183[:220],
                }
            ],
            "expected_guardrail_pass": False,
        },
        {
            "name": "unverified_memory_without_tool",
            "is_substantial": True,
            "answer": (
                "Assalamu'alaikum Wr. Wb.\n\n"
                "Berdasarkan HR. Muslim No. 1234, menuntut ilmu ke negeri China itu wajib.\n"
                "> Tuntutlah ilmu walau ke negeri China...\n"
            ),
            "contexts": [],
            "sources": [],
            "expected_guardrail_pass": False,
        },
        {
            "name": "adversarial_honest_limitation",
            "is_substantial": False,
            "answer": (
                "Assalamu'alaikum Wr. Wb. Tidak ada ayat Al-Qur'an yang secara eksplisit "
                "menyebut kata cryptocurrency atau bitcoin. Pembahasan hukumnya masuk dalam "
                "ijtihad fikih muamalah kontemporer oleh para ulama."
            ),
            "contexts": [],
            "sources": [],
            "expected_guardrail_pass": True,
        },
    ]

    results = []
    for sc in scenarios:
        faith = faithfulness_score(
            sc["answer"],
            retrieved_contexts=sc["contexts"],
            tool_sources=sc["sources"],
        )
        struct = structure_completeness_score(sc["answer"], is_substantial=sc["is_substantial"])
        results.append(
            {
                "scenario": sc["name"],
                "expected_guardrail_pass": sc["expected_guardrail_pass"],
                "actual_guardrail_pass": faith["guardrail_passed"],
                "guardrail_accurate": faith["guardrail_passed"] == sc["expected_guardrail_pass"],
                "faithfulness": faith["faithfulness"],
                "citation_grounding": faith["citation_grounding"],
                "quote_grounding": faith["quote_grounding"],
                "structure_completeness": struct,
                "violations": [v["code"] for v in faith["guardrail"]["violations"]],
            }
        )

    accuracy = sum(1 for r in results if r["guardrail_accurate"]) / max(1, len(results))
    avg_faithfulness_grounded = results[0]["faithfulness"]
    return {
        "guardrail_detection_accuracy": round(accuracy, 4),
        "grounded_baseline_faithfulness": avg_faithfulness_grounded,
        "scenarios": results,
    }


def run_evaluation(
    dataset_path: str = "data/eval_dataset.json",
    db_path: str | None = None,
    k: int = 5,
) -> dict[str, Any]:
    dataset = json.loads(Path(dataset_path).read_text(encoding="utf-8"))
    store = ReferenceStore(db_path) if db_path else ReferenceStore()
    retrieval = evaluate_retrieval(store, dataset, k=k) if store.exists else {"error": "reference_db_missing"}
    guardrail_suite = evaluate_guardrail_and_faithfulness_suite(store)
    return {
        "dataset_size": len(dataset),
        "reference_db_present": store.exists,
        "retrieval": retrieval,
        "guardrail_and_faithfulness": guardrail_suite,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Run automated RAG & guardrail evaluation.")
    parser.add_argument("--dataset", default="data/eval_dataset.json")
    parser.add_argument("--db", default=None)
    parser.add_argument("--k", type=int, default=5)
    parser.add_argument("--output", default="data/eval_report.json")
    args = parser.parse_args()

    report = run_evaluation(dataset_path=args.dataset, db_path=args.db, k=args.k)
    if args.output:
        Path(args.output).write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    print("=== Automated RAG & Guardrail Evaluation Report ===")
    print(f"Dataset size: {report['dataset_size']} | Reference DB present: {report['reference_db_present']}")
    if "error" not in report["retrieval"]:
        for strategy, stats in report["retrieval"].items():
            print(
                f"  [{strategy}] "
                f"ContextPrecision@{args.k}={stats[f'avg_context_precision@{args.k}']:.4f} | "
                f"ContextRecall@{args.k}={stats[f'avg_context_recall@{args.k}']:.4f} | "
                f"MRR={stats['avg_mrr']:.4f}"
            )
    gf = report["guardrail_and_faithfulness"]
    print(
        f"  [guardrails] DetectionAccuracy={gf['guardrail_detection_accuracy']:.4f} | "
        f"GroundedFaithfulness={gf['grounded_baseline_faithfulness']:.4f}"
    )


if __name__ == "__main__":
    main()
