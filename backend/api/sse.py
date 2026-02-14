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
    """

    def __init__(self):
        self._queues: dict[str, list[asyncio.Queue]] = {}

    async def publish(self, analysis_id: str, event: dict):
        """Publishes an event to all subscribers of an analysis."""
        if analysis_id not in self._queues:
            return

        data = json.dumps(event)
        for queue in self._queues[analysis_id]:
            await queue.put(data)

    async def subscribe(self, analysis_id: str) -> AsyncGenerator[str, None]:
        """Returns an async generator that yields SSE-formatted events."""
        queue: asyncio.Queue = asyncio.Queue()

        if analysis_id not in self._queues:
            self._queues[analysis_id] = []
        self._queues[analysis_id].append(queue)

        try:
            while True:
                data = await queue.get()
                yield f"data: {data}\n\n"

                # Check for terminal events
                parsed = json.loads(data)
                if parsed.get("event") in ("pipeline_complete", "pipeline_error"):
                    break
        finally:
            if analysis_id in self._queues:
                self._queues[analysis_id].remove(queue)
                if not self._queues[analysis_id]:
                    del self._queues[analysis_id]
