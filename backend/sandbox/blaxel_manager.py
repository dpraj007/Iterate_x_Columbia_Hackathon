"""
Blaxel SDK wrapper — create, get, delete sandboxes.

All Blaxel interactions go through this file.
If you swap sandboxing providers, you change ONLY this file.

See: docs/architecture/LLD_sandbox.md § 9
"""

import logging
from config.settings import settings

logger = logging.getLogger(__name__)


async def create_negotiation_sandbox(ticker: str, move_id: str):
    """
    Creates (or reuses) a Blaxel sandbox for a single policy negotiation.
    Falls back to a no-op stub when Blaxel is not configured.
    """
    sandbox_name = f"negotiate-{ticker.lower()}-{move_id}"

    if not settings.bl_workspace or settings.bl_workspace == "your-workspace" or not settings.bl_api_key or settings.bl_api_key.startswith("bl-..."):
        logger.info(f"Blaxel not configured — running sandbox '{sandbox_name}' locally (no isolation)")
        return {"name": sandbox_name, "local": True}

    try:
        from blaxel.core import SandboxInstance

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
    except Exception as e:
        logger.warning(f"Blaxel sandbox creation failed ({e}) — falling back to local mode")
        return {"name": sandbox_name, "local": True}


async def cleanup_sandbox(sandbox):
    """
    Cleans up a Blaxel sandbox after negotiation completes.
    No-op for local stubs.
    """
    if isinstance(sandbox, dict) and sandbox.get("local"):
        return

    try:
        await sandbox.delete()
    except Exception as e:
        logger.warning(f"Failed to cleanup sandbox: {e}")
