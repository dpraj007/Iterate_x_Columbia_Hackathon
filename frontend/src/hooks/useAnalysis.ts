/**
 * useAnalysis — Analysis state machine (idle → running → done).
 * Derives layer states from SSE events.
 *
 * See: docs/architecture/LLD_frontend.md § 8
 */

import { useMemo } from "react";
import type { SSEEvent } from "./useSSE";

export interface AgentState {
  id: string;
  status: "idle" | "running" | "done";
  output?: string;
}

export interface ArtifactState {
  id: string;
  name: string;
  content?: string;
}

export interface LayerState {
  id: string;
  name: string;
  description: string;
  status: "idle" | "running" | "done";
  agentCount: number;
  progress: number;
  agents: AgentState[];
  artifacts: ArtifactState[];
}

export function useLayerStatus(events: SSEEvent[]): LayerState[] {
  return useMemo(() => {
    const layers: LayerState[] = [
      { id: "layer_0", name: "Data Gathering", description: "Collecting financial and news data", status: "idle", agentCount: 0, progress: 0, agents: [], artifacts: [] },
      { id: "layer_1", name: "Inference", description: "Deriving insights from raw data", status: "idle", agentCount: 2, progress: 0, agents: [], artifacts: [] },
      { id: "layer_2", name: "Analysis", description: "Generating strategic moves", status: "idle", agentCount: 5, progress: 0, agents: [], artifacts: [] },
      { id: "sandbox", name: "Sandbox", description: "Debate & scoring (L3+L4)", status: "idle", agentCount: 4, progress: 0, agents: [], artifacts: [] },
    ];

    // TODO: Process SSE events to update layer states
    // See: docs/architecture/LLD_frontend.md § 8

    return layers;
  }, [events]);
}
