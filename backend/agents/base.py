"""
Base agent utilities — system prompt + LLM call wrapper with retries.

See: docs/architecture/LLD_pipeline.md § 9
"""

import asyncio
from langchain.messages import SystemMessage, HumanMessage
from agents.llm import get_llm_client
from config.settings import settings


async def call_llm(
    system_prompt: str,
    user_prompt: str,
    retries: int = None,
) -> str:
    """
    Makes a single LLM call with system + user prompt.
    Returns the text response.
    Retries on failure with exponential backoff.
    """
    retries = retries or settings.llm_max_retries
    client = await get_llm_client()

    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt),
    ]

    for attempt in range(retries):
        try:
            response = await client.ainvoke(messages)
            return response.content
        except Exception as e:
            if attempt == retries - 1:
                raise
            wait = 2 ** attempt  # 1s, 2s, 4s
            await asyncio.sleep(wait)
