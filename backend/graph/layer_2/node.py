"""
Layer 2 dispatch node — fans out to 5 parallel analyst agents via Send.

See: docs/architecture/LLD_layer_2.md § 4.1
"""

from langgraph.types import Send
from config.personas import ANALYST_PERSONAS


def dispatch_layer_2(state: dict) -> list[Send]:
    """
    Conditional edge after Layer 1 reduce.
    Dispatches 5 parallel analyst agents.
    Each agent gets F1, F2, and its persona config.
    """
    return [
        Send("analyst_agent", {
            "ticker": state["company_ticker"],
            "f1": state["f1_financial_inference"],
            "f2": state["f2_trend_inference"],
            "persona": persona,
        })
        for persona in ANALYST_PERSONAS
    ]
