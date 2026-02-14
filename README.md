# AI Consulting Agency — Multi-Layer Agent System

> **🎬 [Demo Video](https://youtu.be/eL8CiA8pYV0)**

---

## What Is This?

An AI-powered strategic consulting engine that **generates**, **debates**, and **ranks** business moves for publicly listed companies. Give it a ticker (e.g., `AAPL`, `AMZN`) and it:

1. **Synthesizes** financial and market data
2. **Derives** structured inferences (F1: financial, F2: trends)
3. **Proposes** strategic moves at low, medium, and high risk
4. **Stress-tests** each move through adversarial debate
5. **Scores** and ranks everything with full transparency

The output: a ranked list of strategic recommendations backed by multi-round negotiations between a veteran Critic and three Decision Makers — like a board meeting, automated.

---

## System Architecture

![Team Architecture Diagram](docs/1x.png)

*High-level flow: Layer 0 → Layer 1 → Layer 2 → Sandbox (Layer 3 + 4) → Final Rankings*

| Layer | What Happens | Output |
|-------|--------------|--------|
| **Layer 0** | Synthetic Data Gen. Agent produces financial + news data from the ticker | `financial_data_raw.md`, `news_data_raw.md` |
| **Layer 1** | Financial Inference + Trend Inference agents process raw data in parallel | `F1.md`, `F2.md` |
| **Layer 2** | 5 analyst agents (B1–B5) each propose 3 moves (low/medium/high risk) | `m1.md` … `m15.md` |
| **Layer 3+4** | Critic debates 3 Decision Makers for 10 rounds per move (in Blaxel sandbox) | Negotiation transcripts + scores |
| **Ranking** | Aggregated scores (Impact, Feasibility, Risk-Adjusted Return, Strategic Alignment) | Top 3 recommended + remaining 12 |

Each move is scored out of **120** (3 DMs × 4 metrics × 10 points). Every negotiation is logged and persisted for full auditability.

---

## Quick Start

### Backend

```bash
cd backend
cp .env.example .env   # Add your ANTHROPIC_API_KEY
python test_pipeline.py
```

Output appears in `backend/output/pipeline/<TICKER>/` — raw data, inferences, moves, sandbox logs, and `final_rankings.md`.

### Frontend (when wired)

```bash
cd frontend
npm install
npm run dev
```

---

## Tech Stack

| Component | Stack |
|-----------|-------|
| **LLM** | Anthropic Claude (Haiku) via Python SDK |
| **Orchestration** | LangGraph |
| **Backend** | FastAPI |
| **Frontend** | Next.js, Framer Motion, Tailwind |
| **Sandboxing** | Blaxel (optional, for Layer 3+4 isolation) |

---

## Project Structure

```
Columbia_Hackathon/
├── docs/
│   ├── 1x.png                    # Architecture diagram (this readme)
│   ├── product_idea.md           # Full product specification
│   └── architecture/             # HLD + per-layer LLDs
├── backend/
│   ├── graph/                    # LangGraph pipeline + layer nodes
│   │   ├── layer_0/              # Synthetic data generation
│   │   ├── layer_1/              # Financial + trend inference
│   │   ├── layer_2/              # Analyst agents (moves)
│   │   └── sandbox/              # Critic + DMs + scoring
│   ├── config/                   # Settings, personas
│   ├── agents/                   # LLM client, base agent
│   └── test_pipeline.py         # End-to-end driver
└── frontend/                     # Next.js app (SSE + pipeline viz)
```

---

## Configuration

Set in `backend/.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Required for all LLM calls | — |
| `TEST_TICKER` | Company ticker for `test_pipeline.py` | AAPL |
| `NUM_NEGOTIATION_ROUNDS` | Rounds per move (1–10) | 3 |
| `NUM_ANALYST_AGENTS` | How many Layer 2 analysts (1–5) | 5 |
| `USE_BLAXEL` | Enable Blaxel sandbox for Layer 3+4 | false |
