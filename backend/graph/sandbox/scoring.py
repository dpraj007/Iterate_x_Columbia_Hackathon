"""
Scoring logic — 4 metrics, aggregation after 10 rounds.

See: docs/architecture/LLD_sandbox.md § 6
"""

import asyncio
import json
import re
from agents.base import call_llm
from config.personas import DECISION_MAKER_PERSONAS, SCORING_PROMPT, SCORING_METRICS
from graph.sandbox.conversation import format_transcript
from models.state import SandboxState


async def score_move(state: SandboxState) -> dict:
    """
    After 10 rounds, each DM scores the move on 4 metrics.
    Three parallel scoring calls.
    """
    move = state["move_document"]

    async def _score(dm_persona, conversation_log):
        transcript = format_transcript(conversation_log)
        prompt = SCORING_PROMPT.format(
            move_content=move["content"],
            transcript=transcript,
        )
        response = await call_llm(
            system_prompt=dm_persona["system_prompt"],
            user_prompt=prompt,
        )
        try:
            scores = json.loads(response)
        except json.JSONDecodeError:
            scores = _extract_scores_fallback(response)
        return dm_persona["id"], scores

    tasks = [
        _score(DECISION_MAKER_PERSONAS[0], state["i1"]),
        _score(DECISION_MAKER_PERSONAS[1], state["i2"]),
        _score(DECISION_MAKER_PERSONAS[2], state["i3"]),
    ]
    results = await asyncio.gather(*tasks)

    scores_by_agent = {}
    total = 0
    for dm_id, score_dict in results:
        scores_by_agent[dm_id] = score_dict
        total += sum(score_dict.get(m, 0) for m in SCORING_METRICS)

    return {
        "scores": scores_by_agent,
        "total_score": total,
        "status_updates": [
            {"event": "sandbox_scored", "move": move["move_id"],
             "score": total, "breakdown": scores_by_agent}
        ],
    }


def _extract_scores_fallback(response: str) -> dict:
    """Fallback: extract scores via regex if JSON parsing fails."""
    scores = {}
    for metric in SCORING_METRICS:
        match = re.search(rf'"{metric}":\s*(\d+)', response)
        scores[metric] = int(match.group(1)) if match else 5  # default neutral
    return scores
