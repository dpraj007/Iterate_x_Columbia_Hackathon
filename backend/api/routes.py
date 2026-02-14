"""
FastAPI route definitions.

  POST /api/analyze    — start an analysis pipeline
  GET  /api/stream/:id — SSE stream for real-time progress
  GET  /api/results/:id — fetch completed results

See: docs/architecture/LLD_pipeline.md § 5
"""

import logging
import uuid
from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import StreamingResponse
from models.schemas import AnalyzeRequest, AnalyzeResponse, AnalysisStatus
from api.sse import SSEManager
from agents.base import set_sse_publish
from graph.pipeline import pipeline

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory store for active analyses
active_analyses: dict[str, dict] = {}

sse_manager = SSEManager()


@router.post("/analyze", response_model=AnalyzeResponse)
async def start_analysis(
    request: AnalyzeRequest,
    background_tasks: BackgroundTasks,
):
    """Starts the analysis pipeline for a given ticker."""
    analysis_id = str(uuid.uuid4())
    print(f">>> POST /analyze — ticker={request.ticker}, id={analysis_id}", flush=True)

    active_analyses[analysis_id] = {
        "ticker": request.ticker,
        "status": "running",
        "result": None,
    }

    background_tasks.add_task(_run_pipeline, analysis_id, request.ticker)

    return AnalyzeResponse(
        analysis_id=analysis_id,
        ticker=request.ticker,
        status="running",
        sse_url=f"/api/stream/{analysis_id}",
    )


@router.get("/stream/{analysis_id}")
async def stream_progress(analysis_id: str):
    """SSE endpoint — streams real-time status updates for an analysis."""
    if analysis_id not in active_analyses:
        raise HTTPException(status_code=404, detail="Analysis not found")

    return StreamingResponse(
        sse_manager.subscribe(analysis_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/results/{analysis_id}", response_model=AnalysisStatus)
async def get_results(analysis_id: str):
    """Returns the current status and results (if complete) for an analysis."""
    if analysis_id not in active_analyses:
        raise HTTPException(status_code=404, detail="Analysis not found")

    analysis = active_analyses[analysis_id]
    return AnalysisStatus(
        analysis_id=analysis_id,
        ticker=analysis["ticker"],
        status=analysis["status"],
        error=analysis.get("error"),
        result=analysis.get("result"),
    )


async def _run_pipeline(analysis_id: str, ticker: str):
    """Runs the LangGraph pipeline and streams status updates via SSE in real-time."""
    seen_updates = 0

    # Make SSE publishing available to all LLM calls via contextvar
    async def publish_event(event: dict):
        await sse_manager.publish(analysis_id, event)

    set_sse_publish(publish_event)

    try:
        # Use astream to get intermediate state updates after each node
        final_state = None
        async for state_chunk in pipeline.astream(
            {"company_ticker": ticker},
            stream_mode="values",
        ):
            final_state = state_chunk

            # Publish any new status_updates to SSE
            updates = state_chunk.get("status_updates", [])
            if len(updates) > seen_updates:
                for update in updates[seen_updates:]:
                    await sse_manager.publish(analysis_id, update)
                seen_updates = len(updates)

        if final_state is None:
            raise RuntimeError("Pipeline produced no output")

        active_analyses[analysis_id]["status"] = "complete"
        active_analyses[analysis_id]["result"] = {
            "recommended_moves": final_state["recommended_moves"],
            "other_moves": final_state["other_moves"],
            "f1": final_state["f1_financial_inference"],
            "f2": final_state["f2_trend_inference"],
            "conversation_logs": final_state["conversation_logs"],
        }

        await sse_manager.publish(analysis_id, {
            "event": "pipeline_complete", "status": "done",
        })

    except Exception as e:
        logger.exception(f"Pipeline failed for {ticker}")
        active_analyses[analysis_id]["status"] = "error"
        active_analyses[analysis_id]["error"] = str(e)  # Store error details
        await sse_manager.publish(analysis_id, {
            "event": "pipeline_error", "error": str(e),
        })
