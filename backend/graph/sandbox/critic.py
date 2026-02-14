"""
Critic agent logic — round 1 (shared) + rounds 2-10 (individual).

See: docs/architecture/LLD_sandbox.md § 5.1, § 5.3
"""

import asyncio
from agents.base import call_llm
from config.personas import CRITIC_PERSONA
from graph.sandbox.conversation import format_transcript
from models.state import SandboxState


async def critic_round_1(state: SandboxState) -> dict:
    """
    Round 1: Critic reads the move document and produces ONE set of
    counterpoints. This response is appended to ALL three conversation logs.
    """
    move = state["move_document"]

    prompt = f"""
Here is a proposed business move for {state['ticker']}:

{move['content']}

Provide your initial counterpoints to this move. Challenge the reasoning,
question the evidence, and identify risks.

Be concise: respond in 2-3 focused paragraphs. Do not repeat points already made.
"""
    response = await call_llm(
        system_prompt=CRITIC_PERSONA,
        user_prompt=prompt,
        agent_id="critic",
        layer="sandbox",
        max_tokens=768,
    )

    entry = {"role": "critic", "content": response, "round": 1}

    return {
        "i1": [entry],
        "i2": [entry],
        "i3": [entry],
        "current_round": 1,
        "status_updates": [
            {"event": "sandbox_round", "move": move["move_id"],
             "round": 1, "status": "critic_responded"},
            {"event": "sandbox_message", "move": move["move_id"],
             "round": 1, "role": "critic", "channel": "all",
             "content": response},
        ],
    }


async def critic_individual(state: SandboxState) -> dict:
    """
    Rounds 2-10: Critic reads each conversation log SEPARATELY and
    generates an INDIVIDUAL response for each DM.
    Three parallel LLM calls.
    """
    move = state["move_document"]
    round_num = state["current_round"] + 1

    async def _critique(conversation_log, log_key, dm_id):
        transcript = format_transcript(conversation_log)
        prompt = f"""
You are in round {round_num} of negotiation about this move for {state['ticker']}:

{move['content']}

Your conversation with {dm_id} so far:
{transcript}

Respond to {dm_id}'s latest rebuttal. If they made good points, acknowledge
them. If they dodged your concerns, press harder. Raise new counterpoints
if you see additional weaknesses.

Be concise: respond in 2-3 focused paragraphs. Do not repeat points already made.
"""
        response = await call_llm(
            system_prompt=CRITIC_PERSONA,
            user_prompt=prompt,
            agent_id=f"critic_{log_key}",
            layer="sandbox",
            max_tokens=768,
        )
        return log_key, {"role": "critic", "content": response, "round": round_num}

    # 3 parallel critic calls
    tasks = [
        _critique(state["i1"], "i1", "D1 (Growth Strategist)"),
        _critique(state["i2"], "i2", "D2 (Operational Pragmatist)"),
        _critique(state["i3"], "i3", "D3 (Stakeholder Value Advocate)"),
    ]
    results = await asyncio.gather(*tasks)

    status_updates = [
        {"event": "sandbox_round", "move": move["move_id"],
         "round": round_num, "status": "critic_responded"},
    ]

    update = {
        "current_round": round_num,
    }

    for log_key, entry in results:
        update[log_key] = state[log_key] + [entry]
        status_updates.append({
            "event": "sandbox_message", "move": move["move_id"],
            "round": round_num, "role": "critic",
            "channel": log_key, "content": entry["content"],
        })

    update["status_updates"] = status_updates
    return update
