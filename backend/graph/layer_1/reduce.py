"""
Layer 1 reduce node — collects F1 + F2 into parent state.

See: docs/architecture/LLD_layer_1.md § 4.3
"""


def layer_1_reduce(state: dict) -> dict:
    """
    After both inference agents complete, emits layer_complete event.
    F1 and F2 are already written to state by the agent nodes.
    """
    return {
        "status_updates": [
            {"event": "layer_complete", "layer": 1, "status": "done",
             "artifacts": [
                 {"id": "F1", "name": "F1 — Financial Inference",
                  "content": state.get("f1_financial_inference", "")},
                 {"id": "F2", "name": "F2 — Trend Inference",
                  "content": state.get("f2_trend_inference", "")},
             ]}
        ],
    }
