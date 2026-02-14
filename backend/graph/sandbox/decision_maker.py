"""
Decision maker agent logic — D1, D2, D3 respond in parallel.

See: docs/architecture/LLD_sandbox.md § 5.2
"""

import asyncio
from agents.base import call_llm
from config.personas import DECISION_MAKER_PERSONAS
from graph.sandbox.conversation import format_transcript
from models.state import SandboxState


async def dm_respond(state: SandboxState) -> dict:
    """
    All 3 decision makers respond in parallel.
    Each reads their respective conversation log and the original move.
    """
    move = state["move_document"]
    round_num = state["current_round"]

    async def _respond(dm_persona, conversation_log, log_key):
        transcript = format_transcript(conversation_log)
        prompt = f"""
You are defending this business move for {state['ticker']}:

{move['content']}

Here is the negotiation transcript so far:
{transcript}

Respond to the critic's latest points. Defend the move where you believe
it has merit, and concede where the critic makes valid points.

Be concise — respond in 2-3 paragraphs. Address the critic's strongest new point first.
"""
        response = await call_llm(
            system_prompt=dm_persona["system_prompt"],
            user_prompt=prompt,
            max_tokens=2048,
        )
        return log_key, {"role": dm_persona["id"], "content": response, "round": round_num}

    # Run all 3 DM calls in parallel
    tasks = [
        _respond(DECISION_MAKER_PERSONAS[0], state["i1"], "i1"),
        _respond(DECISION_MAKER_PERSONAS[1], state["i2"], "i2"),
        _respond(DECISION_MAKER_PERSONAS[2], state["i3"], "i3"),
    ]
    results = await asyncio.gather(*tasks)

    update = {
        "status_updates": [
            {"event": "sandbox_round", "move": move["move_id"],
             "round": round_num, "status": "dm_responded"}
        ],
    }

    for log_key, entry in results:
        update[log_key] = state[log_key] + [entry]

    return update
