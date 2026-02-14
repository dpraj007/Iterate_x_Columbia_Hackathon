"""
Pydantic models for FastAPI request/response schemas.

See: docs/architecture/LLD_pipeline.md § 7
"""

from pydantic import BaseModel
from typing import Optional


class AnalyzeRequest(BaseModel):
    """POST /api/analyze request body."""
    ticker: str  # e.g., "AAPL", "TSLA"


class AnalyzeResponse(BaseModel):
    """POST /api/analyze response body."""
    analysis_id: str
    ticker: str
    status: str          # "running"
    sse_url: str         # "/api/stream/{analysis_id}"


class ScoreBreakdown(BaseModel):
    """Score breakdown for a single decision maker agent."""
    impact: int
    feasibility: int
    risk_adjusted_return: int
    strategic_alignment: int


class MoveResult(BaseModel):
    """A scored move in the final output."""
    move_id: str
    total_score: int
    scores_by_agent: dict[str, ScoreBreakdown]
    move_document: dict


class AnalysisResult(BaseModel):
    """Complete analysis results."""
    recommended_moves: list[MoveResult]
    other_moves: list[MoveResult]
    f1: str
    f2: str
    conversation_logs: list[dict]


class AnalysisStatus(BaseModel):
    """GET /api/results/:id response body."""
    analysis_id: str
    ticker: str
    status: str                           # "running" | "complete" | "error"
    error: Optional[str] = None           # Optional error message
    result: Optional[AnalysisResult] = None
