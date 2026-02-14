/**
 * API client — POST /analyze, GET /results/:id
 *
 * See: docs/architecture/LLD_pipeline.md § 5
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export async function startAnalysis(ticker: string) {
  console.log('[API] Starting analysis', { ticker, apiBase: API_BASE });

  const url = `${API_BASE}/api/analyze`;
  const body = { ticker };

  console.log('[API] POST request', { url, body });

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  console.log('[API] Response status', {
    status: res.status,
    statusText: res.statusText,
    ok: res.ok
  });

  if (!res.ok) {
    console.error('[API] Analysis start failed', {
      status: res.status,
      statusText: res.statusText
    });
    throw new Error(`Failed to start analysis: ${res.statusText}`);
  }

  const data = await res.json();
  console.log('[API] Analysis started successfully', data);
  return data;
}

export async function getResults(analysisId: string) {
  console.log('[API] Fetching results', { analysisId, apiBase: API_BASE });

  const url = `${API_BASE}/api/results/${analysisId}`;
  console.log('[API] GET request', { url });

  const res = await fetch(url);

  console.log('[API] Response status', {
    status: res.status,
    statusText: res.statusText,
    ok: res.ok
  });

  if (!res.ok) {
    console.error('[API] Results fetch failed', {
      status: res.status,
      statusText: res.statusText
    });
    throw new Error(`Failed to get results: ${res.statusText}`);
  }

  const data = await res.json();
  console.log('[API] Results fetched successfully', data);
  return data;
}
