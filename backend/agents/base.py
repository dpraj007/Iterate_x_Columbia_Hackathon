"""
Base agent utilities — system prompt + LLM call wrapper with retries.

See: docs/architecture/LLD_pipeline.md § 9
"""

import asyncio
from contextvars import ContextVar
from typing import Callable, Awaitable, Optional
from langchain_core.messages import SystemMessage, HumanMessage
from agents.llm import get_llm_client
from config.settings import settings

# Context variable to hold the SSE publish callback.
# Set by _run_pipeline before the pipeline executes.
_sse_publish: ContextVar[Optional[Callable[[dict], Awaitable[None]]]] = ContextVar(
    "_sse_publish", default=None
)


def set_sse_publish(publish_fn: Callable[[dict], Awaitable[None]]):
    """Set the SSE publish callback for the current async context."""
    _sse_publish.set(publish_fn)


async def call_llm(
    system_prompt: str,
    user_prompt: str,
    retries: int = None,
    agent_id: str = None,
    layer: int | str = None,
    max_tokens: int = None,
) -> str:
    """
    Makes a single LLM call with system + user prompt.
    Returns the text response.
    Streams tokens via SSE if agent_id/layer are provided and a publish callback is set.
    Retries on failure with exponential backoff.
    """
    retries = retries or settings.llm_max_retries
    client = await get_llm_client()

    # Override max_tokens per-call if specified
    if max_tokens is not None:
        client = client.bind(max_tokens=max_tokens)

    messages = [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt),
    ]

    publish = _sse_publish.get(None)
    should_stream = publish is not None and agent_id is not None

    for attempt in range(retries):
        try:
            if should_stream:
                full_text = ""
                async for chunk in client.astream(messages):
                    token = chunk.content if hasattr(chunk, "content") else str(chunk)
                    if token:
                        full_text += token
                        await publish({
                            "event": "llm_token",
                            "agent_id": agent_id,
                            "layer": layer,
                            "token": token,
                        })
                return full_text
            else:
                response = await client.ainvoke(messages)
                return response.content
        except Exception as e:
            if attempt == retries - 1:
                raise
            wait = 2 ** attempt  # 1s, 2s, 4s
            await asyncio.sleep(wait)
