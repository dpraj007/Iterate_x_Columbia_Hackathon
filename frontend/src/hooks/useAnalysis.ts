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
  // Sandbox-specific
  currentMove?: string;
  currentRound?: number;
}

export function useLayerStatus(events: SSEEvent[]): LayerState[] {
  return useMemo(() => {
    console.log('[useLayerStatus] Processing events', { eventCount: events.length });

    const layers: LayerState[] = [
      { id: "layer_0", name: "Data Gathering", description: "Collecting financial and news data", status: "idle", agentCount: 2, progress: 0, agents: [], artifacts: [] },
      { id: "layer_1", name: "Inference", description: "Deriving insights from raw data", status: "idle", agentCount: 2, progress: 0, agents: [], artifacts: [] },
      { id: "layer_2", name: "Analysis", description: "Generating strategic moves", status: "idle", agentCount: 5, progress: 0, agents: [], artifacts: [] },
      { id: "sandbox", name: "Sandbox", description: "Debate & scoring (L3+L4)", status: "idle", agentCount: 4, progress: 0, agents: [], artifacts: [] },
    ];

    for (const event of events) {
      console.log('[useLayerStatus] Processing event:', event);
      // Find matching layer for the event
      const findLayer = (layerKey: string) =>
        layers.find(
          (l) => l.id === layerKey || l.id === `layer_${layerKey}`
        );

      switch (event.event) {
        case "layer_start": {
          const layer = findLayer(event.layer);
          console.log('[useLayerStatus] layer_start', { layer: event.layer, found: !!layer });
          if (layer) layer.status = "running";
          break;
        }

        case "layer_complete": {
          const layer = findLayer(event.layer);
          console.log('[useLayerStatus] layer_complete', {
            layer: event.layer,
            found: !!layer,
            artifacts: event.artifacts
          });
          if (layer) {
            layer.status = "done";
            layer.progress = 100;
            if (event.artifacts && Array.isArray(event.artifacts)) {
              layer.artifacts = event.artifacts.map((a: any) => {
                // Support both string ("F1") and object ({id, name, content}) formats
                if (typeof a === "string") {
                  return { id: a, name: a, content: undefined };
                }
                return {
                  id: a.id || a.name,
                  name: a.name || a.id,
                  content: a.content,
                };
              });
              console.log('[useLayerStatus] Processed artifacts', layer.artifacts);
            }
          }
          break;
        }

        case "agent_start": {
          const layer = findLayer(event.layer);
          console.log('[useLayerStatus] agent_start', {
            layer: event.layer,
            agentId: event.agent_id,
            found: !!layer
          });
          if (layer) {
            const existing = layer.agents.find((a) => a.id === event.agent_id);
            if (existing) {
              existing.status = "running";
            } else {
              layer.agents.push({
                id: event.agent_id,
                status: "running",
              });
            }
          }
          break;
        }

        case "agent_complete": {
          const layer = findLayer(event.layer);
          console.log('[useLayerStatus] agent_complete', {
            layer: event.layer,
            agentId: event.agent_id,
            output: event.output,
            found: !!layer
          });
          if (layer) {
            const existing = layer.agents.find((a) => a.id === event.agent_id);
            if (existing) {
              existing.status = "done";
              existing.output = event.output;
            } else {
              layer.agents.push({
                id: event.agent_id,
                status: "done",
                output: event.output,
              });
            }
            // Recalculate progress
            if (layer.agentCount > 0) {
              const doneCount = layer.agents.filter(
                (a) => a.status === "done"
              ).length;
              layer.progress = Math.round(
                (doneCount / layer.agentCount) * 100
              );
              console.log('[useLayerStatus] Updated progress', {
                layer: layer.id,
                progress: layer.progress,
                doneCount,
                totalCount: layer.agentCount
              });
            }
          }
          break;
        }

        case "sandbox_round": {
          const sandbox = layers.find((l) => l.id === "sandbox");
          console.log('[useLayerStatus] sandbox_round', {
            move: event.move,
            round: event.round,
            found: !!sandbox
          });
          if (sandbox) {
            sandbox.currentMove = event.move;
            sandbox.currentRound = event.round;
            // 15 moves × 10 rounds = 150 total rounds
            const moveIndex = parseInt(event.move?.replace("m", "") || "1") - 1;
            const totalProgress = (moveIndex * 10 + event.round) / 150;
            sandbox.progress = Math.round(totalProgress * 100);
            console.log('[useLayerStatus] Sandbox progress', {
              progress: sandbox.progress,
              moveIndex,
              round: event.round
            });
          }
          break;
        }

        case "sandbox_scored": {
          const sandbox = layers.find((l) => l.id === "sandbox");
          console.log('[useLayerStatus] sandbox_scored', {
            move: event.move,
            score: event.score,
            breakdown: event.breakdown,
            found: !!sandbox
          });
          if (sandbox) {
            sandbox.artifacts.push({
              id: event.move,
              name: `${event.move} — Score: ${event.score}/120`,
              content: JSON.stringify(event.breakdown, null, 2),
            });
          }
          break;
        }
      }
    }

    console.log('[useLayerStatus] Final layer states:', layers.map(l => ({
      id: l.id,
      status: l.status,
      progress: l.progress,
      agentCount: l.agents.length,
      artifactCount: l.artifacts.length
    })));

    return layers;
  }, [events]);
}
