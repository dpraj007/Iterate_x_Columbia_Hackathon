"""
Analyst agent logic — reused with different personas.
Each invocation produces 3 moves (low, medium, high risk).

See: docs/architecture/LLD_layer_2.md § 4.2
"""

import re
from agents.base import call_llm, _sse_publish
from config.personas import MOVE_GENERATION_PROMPT


async def _publish_now(event: dict):
    publish = _sse_publish.get(None)
    if publish:
        await publish(event)


async def analyst_agent(state: dict) -> dict:
    """
    Single analyst agent. Called 5 times in parallel via Send.
    Each invocation has a different persona.
    Produces 3 moves (low, medium, high risk).
    """
    persona = state["persona"]
    ticker = state["ticker"]

    # Publish start events immediately
    await _publish_now({"event": "layer_start", "layer": 2})
    await _publish_now({"event": "agent_start", "layer": 2, "agent_id": persona["id"]})

    prompt = MOVE_GENERATION_PROMPT.format(
        ticker=ticker,
        f1=state["f1"],
        f2=state["f2"],
    )

    raw_response = await call_llm(
        system_prompt=persona["system_prompt"],
        user_prompt=prompt,
        agent_id=persona["id"],
        layer=2,
    )

    moves = _parse_three_moves(raw_response, persona, ticker)

    await _publish_now({
        "event": "agent_complete", "layer": 2,
        "agent_id": persona["id"], "persona": persona["name"],
        "move_count": len(moves),
    })

    return {
        "move_suggestions": moves,
        "status_updates": [],
    }


def _parse_three_moves(response: str, persona: dict, ticker: str) -> list[dict]:
    """Parses the LLM response into 3 structured move dicts."""
    risk_levels = ["low", "medium", "high"]
    moves = []

    sections = _split_into_sections(response)

    for i, (section, risk) in enumerate(zip(sections[:3], risk_levels)):
        move_id = f"m{_get_global_move_index(persona['id'], i)}"
        moves.append({
            "move_id": move_id,
            "agent_id": persona["id"],
            "persona": persona["name"],
            "risk_level": risk,
            "title": _extract_title(section),
            "content": section.strip(),
            "ticker": ticker,
        })

    return moves


def _get_global_move_index(agent_id: str, local_index: int) -> int:
    """Maps (agent_id, local_index) → global move number (1-15)."""
    agent_num = int(agent_id.split("_")[1])
    return (agent_num - 1) * 3 + local_index + 1


def _split_into_sections(response: str) -> list[str]:
    """Splits LLM response into sections by ## [RISK] Move headers."""
    # Split on ## headers that contain risk level keywords
    pattern = r'(?=##\s*\[?\s*(?:Low|Medium|High)[\s\-]*Risk\s*\]?\s*Move)'
    sections = re.split(pattern, response, flags=re.IGNORECASE)
    sections = [s for s in sections if s.strip() and re.search(r'Move', s, re.IGNORECASE)]
    if not sections:
        # Fallback: try --- delimiters
        sections = re.split(r'\n---\n', response)
        sections = [s for s in sections if s.strip()]
    return sections


def _extract_title(section: str) -> str:
    """Extracts the title from a move section header."""
    match = re.search(r'Move:\s*(.+)', section)
    return match.group(1).strip() if match else "Untitled Move"
