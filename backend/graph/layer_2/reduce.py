"""
Layer 2 reduce node — collects m1–m15 into parent state.

See: docs/architecture/LLD_layer_2.md § 4.3
"""


def layer_2_reduce(state: dict) -> dict:
    """
    After all 5 analyst agents complete, sort moves by move_id.
    """
    moves = state.get("move_suggestions", [])
    moves_sorted = sorted(moves, key=lambda m: int(m["move_id"][1:]))

    return {
        "move_suggestions": moves_sorted,
        "status_updates": [
            {"event": "layer_complete", "layer": 2, "status": "done",
             "artifacts": [m["move_id"] for m in moves_sorted],
             "total_moves": len(moves_sorted)}
        ],
    }
