"""
Layer 2 reduce node — collects m1–m15 into parent state.

See: docs/architecture/LLD_layer_2.md § 4.3
"""


def layer_2_reduce(state: dict) -> dict:
    """
    After all 5 analyst agents complete, emit layer_complete event.
    move_suggestions are already accumulated via the Annotated[list, add] reducer.
    We do NOT re-write move_suggestions here to avoid duplicate appends.
    """
    moves = state.get("move_suggestions", [])

    artifacts = [
        {"id": m["move_id"],
         "name": f"{m['move_id']} — {m.get('title', 'Untitled')} ({m.get('risk_level', '?')} risk, {m.get('persona', '')})",
         "content": m.get("content", "")}
        for m in moves
    ]

    return {
        "status_updates": [
            {"event": "layer_complete", "layer": 2, "status": "done",
             "artifacts": artifacts,
             "total_moves": len(moves)}
        ],
    }
