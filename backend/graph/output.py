"""
Rank and output node — sorts scored policies and splits top 3 vs rest.

See: docs/architecture/LLD_pipeline.md § 3
"""

from models.state import PipelineState


def rank_and_output(state: PipelineState) -> dict:
    """
    Takes all 15 scored policies, sorts by total_score descending,
    and splits into top 3 (recommended) and remaining 12 (other).
    """
    scores = state["policy_scores"]
    moves = state["move_suggestions"]

    # Lookup: move_id → move document
    move_lookup = {m["move_id"]: m for m in moves}

    # Sort scores descending
    ranked = sorted(scores, key=lambda s: s["total_score"], reverse=True)

    # Attach move document to each score
    for score_entry in ranked:
        score_entry["move_document"] = move_lookup.get(score_entry["move_id"], {})

    # Split top 3 vs rest
    recommended = ranked[:3]
    other = ranked[3:]

    return {
        "recommended_moves": recommended,
        "other_moves": other,
        "status_updates": [
            {"event": "pipeline_complete",
             "recommended": [r["move_id"] for r in recommended],
             "other": [o["move_id"] for o in other]}
        ],
    }
