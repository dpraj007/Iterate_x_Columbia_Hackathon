/**
 * useSSE — SSE connection hook (connect, parse events, reconnect).
 *
 * See: docs/architecture/LLD_frontend.md § 6
 */

import { useEffect, useRef, useState, useCallback } from "react";

export interface SSEEvent {
  event: string;
  [key: string]: any;
}

/** Map of agent_id → accumulated streaming text */
export type StreamingTokens = Record<string, string>;

/** A single entry in the full LLM stream log */
export interface StreamLogEntry {
  agent_id: string;
  layer: number | string;
  token: string;
  timestamp: number;
}

export function useSSE(analysisId: string) {
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const [streamingTokens, setStreamingTokens] = useState<StreamingTokens>({});
  const [status, setStatus] = useState<
    "connecting" | "connected" | "done" | "error"
  >("connecting");

  // Full persistent stream — every token ever received, never cleared
  const streamLogRef = useRef<StreamLogEntry[]>([]);
  const [streamLogVersion, setStreamLogVersion] = useState(0);

  // Batch token updates for the full stream to avoid excessive re-renders
  const batchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCountRef = useRef(0);

  const flushStreamVersion = useCallback(() => {
    setStreamLogVersion((v) => v + 1);
    pendingCountRef.current = 0;
    batchTimerRef.current = null;
  }, []);

  useEffect(() => {
    if (!analysisId) return;

    const source = new EventSource(`/api/stream/${analysisId}`);

    source.onopen = () => setStatus("connected");

    source.onmessage = (e) => {
      const event: SSEEvent = JSON.parse(e.data);

      if (event.event === "llm_token") {
        // Fast path: update per-agent streaming tokens
        setStreamingTokens((prev) => ({
          ...prev,
          [event.agent_id]: (prev[event.agent_id] || "") + event.token,
        }));

        // Append to persistent full stream log
        streamLogRef.current.push({
          agent_id: event.agent_id,
          layer: event.layer,
          token: event.token,
          timestamp: Date.now(),
        });

        // Batch version bumps — flush every 80ms or every 20 tokens
        pendingCountRef.current++;
        if (!batchTimerRef.current) {
          batchTimerRef.current = setTimeout(flushStreamVersion, 80);
        }
        if (pendingCountRef.current >= 20) {
          if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
          flushStreamVersion();
        }

        return;
      }

      // Clear per-agent streaming output when agent completes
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
        // Final flush
        if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
        flushStreamVersion();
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

    return () => {
      source.close();
      if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
    };
  }, [analysisId, flushStreamVersion]);

  return {
    events,
    status,
    streamingTokens,
    streamLog: streamLogRef.current,
    streamLogVersion,
  };
}
