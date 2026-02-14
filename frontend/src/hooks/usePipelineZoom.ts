/**
 * usePipelineZoom — Zoom state management (which layer is zoomed).
 *
 * See: docs/architecture/LLD_frontend.md § 7
 */

import { useState, useCallback } from "react";

export function usePipelineZoom() {
  const [zoomedLayer, setZoomedLayer] = useState<string | null>(null);

  console.log('[usePipelineZoom] Current state', { zoomedLayer });

  const zoomIn = useCallback((layerId: string) => {
    console.log('[usePipelineZoom] Zooming in', { layerId });
    setZoomedLayer(layerId);
  }, []);

  const zoomOut = useCallback(() => {
    console.log('[usePipelineZoom] Zooming out');
    setZoomedLayer(null);
  }, []);

  const wrappedSetZoomedLayer = useCallback((layer: string | null) => {
    console.log('[usePipelineZoom] Setting zoomed layer', { layer });
    setZoomedLayer(layer);
  }, []);

  return {
    zoomedLayer,
    setZoomedLayer: wrappedSetZoomedLayer,
    zoomIn,
    zoomOut,
    isZoomed: zoomedLayer !== null,
  };
}
