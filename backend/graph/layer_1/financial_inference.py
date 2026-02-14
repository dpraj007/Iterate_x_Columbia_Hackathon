"""
Financial inference agent — produces F1 (Financial Inference Markdown).

Splits the raw financial data into ~20-line chunks, processes pairs of
chunks in parallel, and appends all short inferences to build F1.

See: docs/architecture/LLD_layer_1.md
"""

import asyncio
from agents.base import call_llm
from agents.chunker import split_into_chunks
from config.personas import FINANCIAL_CHUNK_INFERENCE_PERSONA


async def _infer_chunk(ticker: str, chunk: str, chunk_index: int) -> str:
    """Generates a short inference for a single chunk of financial data."""
    prompt = (
        f"Here is section {chunk_index + 1} of the financial data for {ticker}. "
        f"Provide a concise inference (3-5 sentences) analyzing what this "
        f"section reveals:\n\n{chunk}"
    )
    return await call_llm(
        system_prompt=FINANCIAL_CHUNK_INFERENCE_PERSONA,
        user_prompt=prompt,
        max_tokens=512,
    )


async def financial_inference_agent(state: dict) -> dict:
    """
    Produces F1: Financial Inference Markdown.
    Called via Send from dispatch_layer_1.

    Strategy:
    1. Split raw_data into ~20-line chunks
    2. Process chunks in pairs (2 at a time via asyncio.gather)
    3. Append all inferences in order with section separators
    """
    ticker = state["ticker"]
    raw_data = state["raw_data"]

    chunks = split_into_chunks(raw_data, chunk_size=20)
    inferences: list[str] = []

    # Process chunks in pairs — 2 parallel LLM calls at a time
    for i in range(0, len(chunks), 2):
        tasks = [_infer_chunk(ticker, chunks[i], i)]
        if i + 1 < len(chunks):
            tasks.append(_infer_chunk(ticker, chunks[i + 1], i + 1))

        results = await asyncio.gather(*tasks)
        inferences.extend(results)

    # Assemble F1 document
    header = f"# Financial Inference — {ticker}\n"
    body = "\n\n---\n\n".join(inferences)
    f1 = f"{header}\n{body}\n"

    return {
        "f1_financial_inference": f1,
        "status_updates": [
            {"event": "agent_complete", "layer": 1,
             "agent_id": "financial_inference", "output": "F1"}
        ],
    }
