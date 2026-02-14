"""
Trend inference agent — produces F2 (Trend Inference Markdown).

See: docs/architecture/LLD_layer_1.md § 4.2
"""

from agents.base import call_llm
from config.personas import TREND_INFERENCE_PERSONA


async def trend_inference_agent(state: dict) -> dict:
    """
    Produces F2: Trend Inference Markdown.
    Called via Send from dispatch_layer_1.
    """
    prompt = f"""
Here is the raw news and sentiment data for {state['ticker']}:

{state['raw_data']}

Analyze this data and produce your inference document.
"""
    f2 = await call_llm(
        system_prompt=TREND_INFERENCE_PERSONA,
        user_prompt=prompt,
        agent_id="trend_inference",
        layer=1,
    )

    return {
        "f2_trend_inference": f2,
        "status_updates": [
            {"event": "layer_start", "layer": 1},
            {"event": "agent_start", "layer": 1, "agent_id": "trend_inference"},
            {"event": "agent_complete", "layer": 1,
             "agent_id": "trend_inference", "output": "F2"},
        ],
    }
