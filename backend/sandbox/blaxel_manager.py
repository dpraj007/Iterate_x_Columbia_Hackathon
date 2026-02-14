"""
Blaxel SDK wrapper — create, get, delete sandboxes.

All Blaxel interactions go through this file.
If you swap sandboxing providers, you change ONLY this file.

See: docs/architecture/LLD_sandbox.md § 9
"""

import logging
from blaxel.core import SandboxInstance
from config.settings import settings

logger = logging.getLogger(__name__)


async def create_negotiation_sandbox(ticker: str, move_id: str) -> SandboxInstance:
    """
    Creates (or reuses) a Blaxel sandbox for a single policy negotiation.
    """
    sandbox_name = f"negotiate-{ticker.lower()}-{move_id}"

    sandbox = await SandboxInstance.create_if_not_exists({
        "name": sandbox_name,
        "image": "blaxel/base-image:latest",
        "memory": 2048,
        "labels": {
            "ticker": ticker,
            "move": move_id,
            "layer": "sandbox",
            "project": "ai-consulting-agency",
        },
        "region": settings.blaxel_region,
    })

    logger.info(f"Sandbox ready: {sandbox_name}")
    return sandbox


async def cleanup_sandbox(sandbox: SandboxInstance):
    """
    Cleans up a Blaxel sandbox after negotiation completes.
    """
    try:
        await sandbox.delete()
    except Exception as e:
        logger.warning(f"Failed to cleanup sandbox: {e}")


async def save_conversation_to_sandbox(
    sandbox: SandboxInstance,
    log_name: str,
    conversation: list[dict],
):
    """Saves a conversation log to the Blaxel sandbox filesystem."""
    import json
    content = json.dumps(conversation, indent=2)
    await sandbox.fs.write(f"/workspace/logs/{log_name}.json", content)


async def read_conversation_from_sandbox(
    sandbox: SandboxInstance,
    log_name: str,
) -> list[dict]:
    """Reads a conversation log from the Blaxel sandbox filesystem."""
    import json
    content = await sandbox.fs.read(f"/workspace/logs/{log_name}.json")
    return json.loads(content)
