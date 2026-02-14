"""
Financial inference agent — produces F1 (Financial Inference Markdown).

See: docs/architecture/LLD_layer_1.md § 4.2
"""

from agents.base import call_llm
from config.personas import FINANCIAL_INFERENCE_PERSONA


async def financial_inference_agent(state: dict) -> dict:
    """
    Produces F1: Financial Inference Markdown.
    Called via Send from dispatch_layer_1.
    """
    prompt = f"""
Here is the raw financial data for {state['ticker']}:

{state['raw_data']}

Analyze this data and produce your inference document.
"""
    f1 = await call_llm(
        system_prompt=FINANCIAL_INFERENCE_PERSONA,
        user_prompt=prompt,
        agent_id="financial_inference",
        layer=1,
    )

    return {
        "f1_financial_inference": f1,
        "status_updates": [
            {"event": "layer_start", "layer": 1},
            {"event": "agent_start", "layer": 1, "agent_id": "financial_inference"},
            {"event": "agent_complete", "layer": 1,
             "agent_id": "financial_inference", "output": "F1"},
        ],
    }
