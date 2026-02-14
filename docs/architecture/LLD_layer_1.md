# Low-Level Design — Layer 1: Inference from Raw Data

## 1. Purpose

Layer 1 takes the raw data from Layer 0 and produces **two inference documents**:
- **F1** — Financial Inference Markdown
- **F2** — Trend Inference Markdown

These documents elaborate on what the raw data implies. No strategic decisions are made here — only analysis and interpretation.

---

## 2. Inputs & Outputs

| | Description |
|---|---|
| **Input** | `financial_data_raw: str` (JSON from Layer 0) |
| **Input** | `news_data_raw: str` (JSON from Layer 0) |
| **Output** | `f1_financial_inference: str` (F1 markdown document) |
| **Output** | `f2_trend_inference: str` (F2 markdown document) |

---

## 3. Agent Design

### 3.1 Two Agents, Parallel Execution

Layer 1 has exactly 2 agents:

| Agent | Input | Output | Persona |
|-------|-------|--------|---------|
| Financial Inference Agent | `financial_data_raw` | F1 markdown | Quantitative analyst — focuses on numbers, ratios, quarter-over-quarter changes |
| Trend Inference Agent | `news_data_raw` | F2 markdown | Market analyst — focuses on sentiment, narrative, competitive positioning |

Both agents run **in parallel** using LangGraph's `Send` API since their inputs and outputs are independent.

### 3.2 System Prompts

```python
# config/personas.py (Layer 1 personas)

FINANCIAL_INFERENCE_PERSONA = """
You are a senior quantitative analyst at a top-tier investment bank.
You are given raw financial data for a publicly listed company.

Your job is to analyze the data and produce a detailed inference document.
Focus on:
- Revenue trends (quarter-over-quarter, year-over-year)
- Profitability metrics (net income, EPS, margins)
- Balance sheet health (debt levels, cash position, liquidity)
- Stock price momentum and valuation ratios
- Any anomalies or inflection points in the data

Be specific. Cite exact numbers from the data. Do not make strategic
recommendations — only describe what the data shows and what it implies.

Output your analysis as a well-structured Markdown document.
"""

TREND_INFERENCE_PERSONA = """
You are a senior market analyst specializing in competitive intelligence.
You are given news articles, Reddit discussions, prediction market data,
and competitor intelligence for a publicly listed company.

Your job is to analyze this data and produce a detailed inference document
about the market trends surrounding this company. Focus on:
- Overall market sentiment (bullish/bearish and why)
- Key narratives driving sentiment (product launches, regulatory, etc.)
- Competitor movements and their implications
- Prediction market signals (what events are being priced in)
- Reddit/social media sentiment and any notable crowd wisdom

Be specific. Reference specific articles, threads, and market events.
Do not make strategic recommendations — only describe the trends.

Output your analysis as a well-structured Markdown document.
"""
```

---

## 4. LangGraph Implementation

### 4.1 Fan-out using Send

```python
# graph/layer_1/node.py

from langgraph.types import Send

def dispatch_layer_1(state: dict) -> list[Send]:
    """
    Conditional edge after Layer 0. Dispatches two parallel inference agents.
    Returns a list of Send objects — LangGraph runs them in parallel.
    """
    return [
        Send("financial_inference_agent", {
            "agent_type": "financial",
            "raw_data": state["financial_data_raw"],
            "ticker": state["company_ticker"],
        }),
        Send("trend_inference_agent", {
            "agent_type": "trend",
            "raw_data": state["news_data_raw"],
            "ticker": state["company_ticker"],
        }),
    ]
```

### 4.2 Agent Node Functions

```python
# graph/layer_1/financial_inference.py

from agents.base import call_llm
from config.personas import FINANCIAL_INFERENCE_PERSONA

async def financial_inference_agent(state: dict) -> dict:
    """
    Produces F1: Financial Inference Markdown.
    """
    prompt = f"""
Here is the raw financial data for {state['ticker']}:

{state['raw_data']}

Analyze this data and produce your inference document.
"""
    f1 = await call_llm(
        system_prompt=FINANCIAL_INFERENCE_PERSONA,
        user_prompt=prompt,
    )

    return {
        "f1_financial_inference": f1,
        "status_updates": [
            {"event": "agent_complete", "layer": 1, "agent_id": "financial_inference", "output": "F1"}
        ]
    }
```

```python
# graph/layer_1/trend_inference.py

from agents.base import call_llm
from config.personas import TREND_INFERENCE_PERSONA

async def trend_inference_agent(state: dict) -> dict:
    """
    Produces F2: Trend Inference Markdown.
    """
    prompt = f"""
Here is the raw news and sentiment data for {state['ticker']}:

{state['raw_data']}

Analyze this data and produce your inference document.
"""
    f2 = await call_llm(
        system_prompt=TREND_INFERENCE_PERSONA,
        user_prompt=prompt,
    )

    return {
        "f2_trend_inference": f2,
        "status_updates": [
            {"event": "agent_complete", "layer": 1, "agent_id": "trend_inference", "output": "F2"}
        ]
    }
```

### 4.3 Reduce Node

Since `Send` dispatches agents with their own state, we need a way to collect the results back into the parent state. With LangGraph's `Send` pattern, the agent nodes write directly to the parent state keys (`f1_financial_inference`, `f2_trend_inference`). If using a subgraph pattern instead, a reduce node explicitly maps results back:

```python
# graph/layer_1/reduce.py

def layer_1_reduce(state: dict) -> dict:
    """
    No-op if using Send with shared state keys.
    If using subgraph pattern, this maps subgraph outputs
    back to parent state.
    """
    return {
        "status_updates": [
            {"event": "layer_complete", "layer": 1, "status": "done",
             "artifacts": ["F1", "F2"]}
        ]
    }
```

---

## 5. F1 / F2 Document Template

The LLM is instructed to produce markdown, but we can enforce a rough structure via the prompt:

### F1 — Financial Inference

```markdown
# Financial Inference — {TICKER}

## Revenue Analysis
- Q1 2025: $X.XB (↑/↓ X% YoY)
- Q2 2025: $X.XB (↑/↓ X% YoY)
- Trend: [describe]

## Profitability
- Net income: ...
- EPS: ...
- Margin trends: ...

## Balance Sheet Health
- Total debt: ...
- Cash position: ...
- Debt-to-equity: ...

## Stock Performance
- 6-month trend: ...
- Current P/E: ...
- Valuation relative to sector: ...

## Key Observations
1. ...
2. ...
3. ...
```

### F2 — Trend Inference

```markdown
# Market Trend Inference — {TICKER}

## Overall Sentiment
- Bullish / Bearish / Mixed
- Key drivers: ...

## Recent News Highlights
1. [headline] — [source, date] — [implication]
2. ...

## Competitor Landscape
- Competitor A: [recent moves, impact]
- Competitor B: ...

## Social / Crowd Sentiment
- Reddit: [summary of top discussions]
- Key themes: ...

## Prediction Market Signals
- [event]: X% probability — [implication]

## Key Observations
1. ...
2. ...
3. ...
```

---

## 6. LangGraph Wiring (in parent pipeline)

```python
# graph/pipeline.py (Layer 1 section)

from graph.layer_1.node import dispatch_layer_1
from graph.layer_1.financial_inference import financial_inference_agent
from graph.layer_1.trend_inference import trend_inference_agent
from graph.layer_1.reduce import layer_1_reduce

# Add nodes
builder.add_node("financial_inference_agent", financial_inference_agent)
builder.add_node("trend_inference_agent", trend_inference_agent)
builder.add_node("layer_1_reduce", layer_1_reduce)

# Layer 0 → fan-out to 2 parallel inference agents
builder.add_conditional_edges("layer_0_gather", dispatch_layer_1)

# Both agents → reduce
builder.add_edge("financial_inference_agent", "layer_1_reduce")
builder.add_edge("trend_inference_agent", "layer_1_reduce")

# Reduce → Layer 2
builder.add_edge("layer_1_reduce", "layer_2_dispatch")
```

---

## 7. Error Handling

- If one inference agent fails, the other should still complete. The reduce node checks for `None` values and passes partial data to Layer 2 with a warning.
- LLM call retries: 3 attempts with exponential backoff (handled in `agents/base.py`).
- If raw data was partially missing (Layer 0 warnings), the prompt should note: "Some data sources were unavailable. Work with what is available."

---

## 8. Testing Strategy

- **Unit test per agent:** Mock LLM call, verify markdown structure of output.
- **Integration test:** Feed known financial JSON + news JSON, verify F1 and F2 are produced and non-empty.
- **Parallel execution test:** Verify both agents run concurrently (timing check).
