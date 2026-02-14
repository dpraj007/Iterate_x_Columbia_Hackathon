"""
Trend inference agent — produces F2 (Trend Inference Markdown).

See: docs/architecture/LLD_layer_1.md § 4.2
"""

from agents.base import call_llm, _sse_publish
from config.personas import TREND_INFERENCE_PERSONA


async def _publish_now(event: dict):
    publish = _sse_publish.get(None)
    if publish:
        await publish(event)


async def trend_inference_agent(state: dict) -> dict:
    """
    Produces F2: Trend Inference Markdown.
    Called via Send from dispatch_layer_1.
    """
    await _publish_now({"event": "layer_start", "layer": 1})
    await _publish_now({"event": "agent_start", "layer": 1, "agent_id": "trend_inference"})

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

    await _publish_now({
        "event": "agent_complete", "layer": 1,
        "agent_id": "trend_inference", "output": "F2",
    })

    return {
        "f2_trend_inference": f2,
        "status_updates": [],
    }
