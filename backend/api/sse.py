"""
SSE stream manager — event queue and broadcast.

See: docs/architecture/LLD_pipeline.md § 6
"""

import asyncio
import json
from typing import AsyncGenerator


class SSEManager:
    """
    Manages Server-Sent Event streams for multiple concurrent analyses.
    Each analysis_id has its own list of subscriber queues.
    Buffers all events so late subscribers get the full history.
    """

    def __init__(self):
        self._queues: dict[str, list[asyncio.Queue]] = {}
        self._history: dict[str, list[str]] = {}

    async def publish(self, analysis_id: str, event: dict):
        """Publishes an event to all subscribers and buffers it."""
        data = json.dumps(event)

        # Buffer for late subscribers
        if analysis_id not in self._history:
            self._history[analysis_id] = []
        self._history[analysis_id].append(data)

        # Send to live subscribers
        if analysis_id in self._queues:
            for queue in self._queues[analysis_id]:
                await queue.put(data)

    async def subscribe(self, analysis_id: str) -> AsyncGenerator[str, None]:
        """Returns an async generator that yields SSE-formatted events."""
        queue: asyncio.Queue = asyncio.Queue()

        if analysis_id not in self._queues:
            self._queues[analysis_id] = []
        self._queues[analysis_id].append(queue)

        try:
            # Replay buffered events first
            for data in self._history.get(analysis_id, []):
                yield f"data: {data}\n\n"
                parsed = json.loads(data)
                if parsed.get("event") in ("pipeline_complete", "pipeline_error"):
                    return

            # Then stream live events
            while True:
                data = await queue.get()
                yield f"data: {data}\n\n"

                parsed = json.loads(data)
                if parsed.get("event") in ("pipeline_complete", "pipeline_error"):
                    break
        finally:
            if analysis_id in self._queues:
                self._queues[analysis_id].remove(queue)
                if not self._queues[analysis_id]:
                    del self._queues[analysis_id]
