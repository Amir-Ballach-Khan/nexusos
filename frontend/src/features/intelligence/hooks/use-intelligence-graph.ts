
"use client";

import { useCallback, useEffect, useState } from "react";

import type { IntelligenceGraph } from "../types/intelligence-graph";

interface UseIntelligenceGraphReturn {
  graph: IntelligenceGraph | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useIntelligenceGraph(): UseIntelligenceGraphReturn {
  const [graph, setGraph] = useState<IntelligenceGraph | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGraph() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/intelligence/graph", {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          signal: controller.signal,
        });

        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          const message =
            typeof payload === "object" &&
            payload !== null &&
            "detail" in payload &&
            typeof payload.detail === "string"
              ? payload.detail
              : "Unable to load organizational intelligence graph.";

          throw new Error(message);
        }

        if (
          typeof payload !== "object" ||
          payload === null ||
          !("nodes" in payload) ||
          !Array.isArray(payload.nodes) ||
          !("edges" in payload) ||
          !Array.isArray(payload.edges) ||
          !("metadata" in payload) ||
          !("scope" in payload)
        ) {
          throw new Error("The intelligence graph response is invalid.");
        }

        setGraph(payload as IntelligenceGraph);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while loading the graph."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadGraph();

    return () => {
      controller.abort();
    };
  }, [refreshKey]);

  return {
    graph,
    loading,
    error,
    refresh,
  };
}
