"""
FastAPI route definitions.

  POST /api/analyze    — start an analysis pipeline
  GET  /api/stream/:id — SSE stream for real-time progress
  GET  /api/results/:id — fetch completed results

See: docs/architecture/LLD_pipeline.md § 5
"""

import uuid
from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import StreamingResponse
from models.schemas import AnalyzeRequest, AnalyzeResponse, AnalysisStatus
from api.sse import SSEManager
from graph.pipeline import pipeline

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
        result=analysis.get("result"),
    )


async def _run_pipeline(analysis_id: str, ticker: str):
    """
    Runs the LangGraph pipeline via astream and publishes status_updates
    to SSE subscribers in real time. Accumulates the final state from
    the stream — no double invocation.
    """
    try:
        final_state: dict = {"company_ticker": ticker}

        async for event in pipeline.astream(
            {"company_ticker": ticker},
            stream_mode="updates",
        ):
            for node_name, node_output in event.items():
                # Merge node output into final_state
                for key, value in node_output.items():
                    if key == "status_updates":
                        final_state.setdefault("status_updates", [])
                        final_state["status_updates"].extend(value)
                    elif isinstance(value, list) and isinstance(
                        final_state.get(key), list
                    ):
                        # For Annotated[list, add] fields — extend
                        final_state[key].extend(value)
                    else:
                        final_state[key] = value

                # Publish status_updates to SSE
                for update in node_output.get("status_updates", []):
                    await sse_manager.publish(analysis_id, update)

        active_analyses[analysis_id]["status"] = "complete"
        active_analyses[analysis_id]["result"] = {
            "recommended_moves": final_state.get("recommended_moves", []),
            "other_moves": final_state.get("other_moves", []),
            "f1": final_state.get("f1_financial_inference", ""),
            "f2": final_state.get("f2_trend_inference", ""),
            "conversation_logs": final_state.get("conversation_logs", []),
        }

        await sse_manager.publish(analysis_id, {
            "event": "pipeline_complete", "status": "done",
        })

    except Exception as e:
        active_analyses[analysis_id]["status"] = "error"
        await sse_manager.publish(analysis_id, {
            "event": "pipeline_error", "error": str(e),
        })
