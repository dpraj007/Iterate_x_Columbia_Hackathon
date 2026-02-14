/**
 * ScoreBreakdown — 4-metric radar chart per move.
 * Shows Impact, Feasibility, Risk-Adjusted Return, Strategic Alignment.
 *
 * See: docs/architecture/LLD_frontend.md § 9
 */

"use client";

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { SCORING_METRICS } from "@/lib/constants";
import type { ScoreBreakdown as ScoreBreakdownType } from "@/lib/types";

interface ScoreBreakdownProps {
  scores_by_agent: Record<string, ScoreBreakdownType>;
}

const AGENT_COLORS: Record<string, string> = {
  D1: "#06b6d4", // cyan
  D2: "#10b981", // emerald
  D3: "#f59e0b", // amber
};

const FALLBACK_COLORS = ["#8b5cf6", "#ec4899", "#14b8a6"];

export function ScoreBreakdown({ scores_by_agent }: ScoreBreakdownProps) {
  if (!scores_by_agent || typeof scores_by_agent !== "object") return null;

  const agents = Object.keys(scores_by_agent).filter(
    (k) => typeof scores_by_agent[k] === "object"
  );

  if (agents.length === 0) return null;

  // Transform data for Recharts radar
  const data = SCORING_METRICS.map((metric) => {
    const point: Record<string, string | number> = { metric: metric.label };
    for (const agent of agents) {
      const agentScores = scores_by_agent[agent] || {};
      point[agent] = agentScores[metric.key as keyof ScoreBreakdownType] ?? 0;
    }
    return point;
  });

  return (
    <div className="mt-4">
      <ResponsiveContainer width="100%" height={180}>
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
          <PolarGrid
            stroke="#27272a"
            strokeDasharray="3 3"
          />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: "#71717a", fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#18181b",
              border: "1px solid #27272a",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{ color: "#fafafa" }}
          />
          {agents.map((agent) => (
            <Radar
              key={agent}
              name={agent}
              dataKey={agent}
              stroke={AGENT_COLORS[agent] || FALLBACK_COLORS[agents.indexOf(agent) % FALLBACK_COLORS.length]}
              fill={AGENT_COLORS[agent] || FALLBACK_COLORS[agents.indexOf(agent) % FALLBACK_COLORS.length]}
              fillOpacity={0.15}
              strokeWidth={2}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex justify-center gap-4 mt-1">
        {agents.map((agent) => (
          <div key={agent} className="flex items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: AGENT_COLORS[agent] || FALLBACK_COLORS[agents.indexOf(agent) % FALLBACK_COLORS.length] }}
            />
            <span className="text-xs text-zinc-500">{agent}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
