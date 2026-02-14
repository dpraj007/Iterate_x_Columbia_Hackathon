"""
Quick test for Sandbox (Layer 3+4) — Critic vs Decision Makers negotiation + scoring.
Run from backend/:  python test_sandbox.py

Reads one move from backend/output/moves/ and runs the full sandbox subgraph
(bypassing Blaxel). Writes conversation logs and scores to output/sandbox/.

Environment variables:
  TEST_MOVE    — which move to test (default: m1)
  MAX_ROUNDS   — negotiation rounds (default: 3, production: 10)
  TEST_TICKER  — company ticker (default: AAPL)

Prerequisite: run test_layer_0.py, test_layer_1.py, test_layer_2.py first.
"""

import asyncio
import json
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from graph.sandbox.subgraph import sandbox_subgraph
from graph.sandbox.conversation import format_transcript


async def main():
    output_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")
    moves_dir = os.path.join(output_dir, "moves")

    # Config from env
    move_id = os.environ.get("TEST_MOVE", "m1")
    max_rounds = int(os.environ.get("MAX_ROUNDS", "3"))
    ticker = os.environ.get("TEST_TICKER", "AAPL")

    # Read the move file
    move_path = os.path.join(moves_dir, f"{move_id}.md")
    if not os.path.exists(move_path):
        print(f"ERROR: Move file not found: {move_path}")
        print("Run test_layer_2.py first.")
        return

    with open(move_path, "r", encoding="utf-8") as f:
        move_content = f.read()

    # Build the move document dict (matches MoveSuggestion structure)
    move_document = {
        "move_id": move_id,
        "content": move_content,
        "ticker": ticker,
    }

    print(f"Running Sandbox for {move_id} ({ticker})")
    print(f"  Rounds: {max_rounds}")
    print(f"  Move file: {move_path}")
    print(f"  Agents: 1 Critic + 3 Decision Makers (D1, D2, D3)")
    print()

    # Prepare subgraph input (bypassing Blaxel entirely)
    subgraph_input = {
        "move_document": move_document,
        "ticker": ticker,
        "i1": [],
        "i2": [],
        "i3": [],
        "current_round": 0,
        "max_rounds": max_rounds,
        "scores": {},
        "total_score": 0,
        "status_updates": [],
    }

    # Stream the subgraph execution so we can see progress
    print("--- Negotiation Progress ---")
    result = None
    async for event in sandbox_subgraph.astream(subgraph_input, stream_mode="updates"):
        for node_name, node_output in event.items():
            updates = node_output.get("status_updates", [])
            for update in updates:
                evt = update.get("event", "")
                if evt == "sandbox_round":
                    r = update.get("round", "?")
                    status = update.get("status", "")
                    print(f"  Round {r}: {status}")
                elif evt == "sandbox_scored":
                    score = update.get("score", "?")
                    print(f"  SCORED: {score}/120")

    # Get the final state by invoking (astream consumed the run)
    result = await sandbox_subgraph.ainvoke(subgraph_input)

    # Write outputs
    sandbox_out = os.path.join(output_dir, "sandbox", move_id)
    os.makedirs(sandbox_out, exist_ok=True)

    # Write conversation transcripts as readable markdown
    for log_key, dm_name in [("i1", "D1_Growth_Strategist"), ("i2", "D2_Operational_Pragmatist"), ("i3", "D3_Stakeholder_Value_Advocate")]:
        transcript = format_transcript(result[log_key])
        transcript_path = os.path.join(sandbox_out, f"{log_key}_{dm_name}.md")
        with open(transcript_path, "w", encoding="utf-8") as f:
            f.write(f"# Negotiation Transcript: Critic vs {dm_name.replace('_', ' ')}\n")
            f.write(f"**Move:** {move_id} | **Ticker:** {ticker} | **Rounds:** {max_rounds}\n\n---\n\n")
            f.write(transcript)
        print(f"  Written: {transcript_path}")

    # Write raw conversation logs as JSON
    logs_json_path = os.path.join(sandbox_out, "conversation_logs.json")
    with open(logs_json_path, "w", encoding="utf-8") as f:
        json.dump({
            "i1": result["i1"],
            "i2": result["i2"],
            "i3": result["i3"],
        }, f, indent=2)

    # Write scores
    scores_path = os.path.join(sandbox_out, "scores.md")
    scores = result.get("scores", {})
    total = result.get("total_score", 0)

    with open(scores_path, "w", encoding="utf-8") as f:
        f.write(f"# Scoring Results: {move_id}\n\n")
        f.write(f"**Ticker:** {ticker} | **Rounds:** {max_rounds} | **Total Score:** {total}/120\n\n")
        f.write("---\n\n")

        for dm_id, dm_scores in scores.items():
            dm_total = sum(v for k, v in dm_scores.items() if k != "reasoning")
            reasoning = dm_scores.get("reasoning", "No reasoning provided")
            f.write(f"## {dm_id}\n\n")
            f.write(f"| Metric | Score |\n")
            f.write(f"|--------|-------|\n")
            for metric in ["impact", "feasibility", "risk_adjusted_return", "strategic_alignment"]:
                f.write(f"| {metric.replace('_', ' ').title()} | {dm_scores.get(metric, '?')}/10 |\n")
            f.write(f"| **Subtotal** | **{dm_total}/40** |\n\n")
            f.write(f"*Reasoning:* {reasoning}\n\n---\n\n")

    # Write scores JSON
    scores_json_path = os.path.join(sandbox_out, "scores.json")
    with open(scores_json_path, "w", encoding="utf-8") as f:
        json.dump({
            "move_id": move_id,
            "total_score": total,
            "scores_by_agent": scores,
        }, f, indent=2)

    print(f"\n  Scores: {scores_path}")
    print(f"\nDone. Total score for {move_id}: {total}/120")
    print(f"All outputs in: {sandbox_out}/")


if __name__ == "__main__":
    asyncio.run(main())
