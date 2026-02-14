import { useMemo, useState, useEffect } from "react";
import { type SSEEvent } from "./useSSE";

export interface AgentState {
    id: string;
    name: string;
    status: "idle" | "running" | "done" | "error";
    startTime?: number;
    endTime?: number;
}

export interface ArtifactState {
    id: string;
    title: string;
    type: string;
    content: string;
    url?: string;
}

export interface LayerState {
    id: string;
    name: string;
    description: string;
    status: "idle" | "running" | "done" | "error";
    progress: number;
    agentCount: number;
    agents: AgentState[];
    artifacts: ArtifactState[];
}

const INITIAL_LAYERS: LayerState[] = [
    {
        id: "layer0",
        name: "Layer 0: Genesis",
        description: "Idea Generation & Hypothesis Formation",
        status: "idle",
        progress: 0,
        agentCount: 3,
        agents: [],
        artifacts: [],
    },
    {
        id: "layer1",
        name: "Layer 1: Strategy",
        description: "Strategic Analysis & Market Fit",
        status: "idle",
        progress: 0,
        agentCount: 5,
        agents: [],
        artifacts: [],
    },
    {
        id: "layer2",
        name: "Layer 2: Operations",
        description: "Operational Feasibility & resource planning",
        status: "idle",
        progress: 0,
        agentCount: 4,
        agents: [],
        artifacts: [],
    },
    {
        id: "sandbox",
        name: "Layer 4: Sandbox",
        description: "Simulation & Stress Testing",
        status: "idle",
        progress: 0,
        agentCount: 4,
        agents: [],
        artifacts: [],
    },
];

export function useLayerStatus(events: SSEEvent[]) {
    const [mockEvents, setMockEvents] = useState<SSEEvent[]>([]);

    // Simulation effect for demo purposes
    useEffect(() => {
        // Only run simulation if no real events
        if (events.length > 0) return;

        let isMounted = true;
        const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

        const runSimulation = async () => {
            await delay(1000);
            if (!isMounted) return;
            setMockEvents(prev => [...prev, { event: "layer_start", layerId: "layer0" }]);

            await delay(1000);
            if (!isMounted) return;
            setMockEvents(prev => [...prev, { event: "layer_update", layerId: "layer0", progress: 20, status: "running" }]);

            await delay(800);
            if (!isMounted) return;
            setMockEvents(prev => [...prev, { event: "agent_start", layerId: "layer0", agentId: "a1", name: "Market Researcher" }]);

            await delay(1500);
            if (!isMounted) return;
            setMockEvents(prev => [...prev, { event: "layer_update", layerId: "layer0", progress: 50, status: "running" }]);
            setMockEvents(prev => [...prev, { event: "agent_complete", layerId: "layer0", agentId: "a1" }]);

            await delay(1000);
            if (!isMounted) return;
            setMockEvents(prev => [...prev, { event: "artifact_created", layerId: "layer0", artifact: { id: "doc1", title: "Initial Findings", type: "report", content: "Based on the ticker analysis..." } }]);

            await delay(1000);
            if (!isMounted) return;
            setMockEvents(prev => [...prev, { event: "layer_update", layerId: "layer0", progress: 100, status: "done" }]);
            setMockEvents(prev => [...prev, { event: "layer_start", layerId: "layer1" }]);
        };

        runSimulation();

        return () => { isMounted = false; };
    }, [events]);

    const effectiveEvents = events.length > 0 ? events : mockEvents;

    const layers = useMemo(() => {
        // Deep copy initial state to avoid mutation issues
        const currentLayers = JSON.parse(JSON.stringify(INITIAL_LAYERS)) as LayerState[];

        effectiveEvents.forEach(event => {
            const layer = currentLayers.find(l => l.id === event.layerId);
            if (!layer) return;

            if (event.event === "layer_start") {
                layer.status = "running";
            }
            if (event.event === "layer_update") {
                if (event.status) layer.status = event.status;
                if (event.progress) layer.progress = event.progress;
            }
            if (event.event === "layer_complete") {
                layer.status = "done";
                layer.progress = 100;
            }
            if (event.event === "agent_start") {
                layer.agents.push({
                    id: event.agentId,
                    name: event.name || "Agent",
                    status: "running"
                });
            }
            if (event.event === "agent_complete") {
                const agent = layer.agents.find(a => a.id === event.agentId);
                if (agent) agent.status = "done";
            }
            if (event.event === "artifact_created") {
                layer.artifacts.push(event.artifact);
            }
        });

        return currentLayers;
    }, [effectiveEvents]);

    return layers;
}
