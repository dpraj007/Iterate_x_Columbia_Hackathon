/**
 * useSSE — SSE connection hook (connect, parse events, reconnect).
 *
 * See: docs/architecture/LLD_frontend.md § 6
 */

import { useEffect, useState } from "react";

export interface SSEEvent {
  event: string;
  [key: string]: any;
}

/** Map of agent_id → accumulated streaming text */
export type StreamingTokens = Record<string, string>;

export function useSSE(analysisId: string) {
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const [streamingTokens, setStreamingTokens] = useState<StreamingTokens>({});
  const [status, setStatus] = useState<
    "connecting" | "connected" | "done" | "error"
  >("connecting");

  useEffect(() => {
    if (!analysisId) return;

    const source = new EventSource(`/api/stream/${analysisId}`);

    source.onopen = () => setStatus("connected");

    source.onmessage = (e) => {
      const event: SSEEvent = JSON.parse(e.data);

      if (event.event === "llm_token") {
        // Fast path: only update the streaming tokens map, skip main events array
        setStreamingTokens((prev) => ({
          ...prev,
          [event.agent_id]: (prev[event.agent_id] || "") + event.token,
        }));
        return;
      }

      // Clear streaming output when agent completes
      if (event.event === "agent_complete") {
        setStreamingTokens((prev) => {
          const next = { ...prev };
          delete next[event.agent_id];
          return next;
        });
      }

      setEvents((prev) => [...prev, event]);

      if (event.event === "pipeline_complete") {
        setStatus("done");
        source.close();
      }
      if (event.event === "pipeline_error") {
        setStatus("error");
        source.close();
      }
    };

    source.onerror = () => {
      setStatus("error");
      source.close();
    };

    return () => source.close();
  }, [analysisId]);

  return { events, status, streamingTokens };
}
