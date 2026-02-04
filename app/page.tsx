"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { generateSlideHtml } from "@/lib/slide-html";
import {
  SLIDE_WIDTH_PX,
  SLIDE_HEIGHT_PX,
  PREVIEW_WIDTH_PX,
  PREVIEW_HEIGHT_PX,
} from "@/lib/slide-constants";
import { EditSlideModal } from "@/app/components/EditSlideModal";

const COLS = 4;
const ROWS = 12;
const DEFAULT_ASIS = [1, 2, 3, 4];
const DEFAULT_TOBE = [2, 3, 4, 5];

// 16:9 비율 고정 (1280×720과 동일 비율)
const SLIDE_DISPLAY_W = 480;
const SLIDE_DISPLAY_H = 270; // 480 * (9/16) = 270
const WRAPPER_PADDING = 20;
const CELL_W = SLIDE_DISPLAY_W + WRAPPER_PADDING * 2;
const CELL_H = SLIDE_DISPLAY_H + WRAPPER_PADDING * 2;
const SCALE = Math.min(
  SLIDE_DISPLAY_W / PREVIEW_WIDTH_PX,
  SLIDE_DISPLAY_H / PREVIEW_HEIGHT_PX
); // 0.375

type PreviewData = {
  roadmap: { stage_number: number; stage_name: string; stage_profile: string }[];
  area: string;
  action_plan_items: string[];
  stages: { stage: number; stage_profile: string; definition?: string; growing_pains?: string; transition_signals_items?: string[]; activities_items?: string[]; current_state?: string; checklist_items?: string[] }[];
} | null;

type CellTransition = { asIs: number; toBe: number };

function useAreas() {
  const [areas, setAreas] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/areas")
      .then((r) => r.json())
      .then((d) => {
        setAreas((d.areas ?? []).map((a: { name: string }) => a.name));
      })
      .catch(() => setAreas([]))
      .finally(() => setLoading(false));
    return () => {};
  }, []);
  return { areas, loading };
}

function usePreview(area: string, asIs: number, toBe: number, refreshKey?: number) {
  const [data, setData] = useState<PreviewData>(null);
  useEffect(() => {
    if (!area || asIs < 1 || toBe > 5) return;
    const params = new URLSearchParams({
      area,
      asIs: String(asIs),
      toBe: String(toBe),
    });
    fetch(`/api/preview?${params}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, [area, asIs, toBe, refreshKey]);
  return data;
}

function SlideCell({
  areaName,
  asIs,
  toBe,
  isSelected,
  onClick,
  previewKey,
}: {
  areaName: string;
  asIs: number;
  toBe: number;
  isSelected: boolean;
  onClick: () => void;
  previewKey?: number;
}) {
  const data = usePreview(areaName, asIs, toBe, previewKey);
  const slideHtml = useMemo(
    () =>
      data
        ? generateSlideHtml(data, {
            width: PREVIEW_WIDTH_PX,
            height: PREVIEW_HEIGHT_PX,
          })
        : "",
    [data]
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
      style={{
        width: CELL_W,
        height: CELL_H,
        border: `1px solid ${isSelected ? "var(--selected)" : "#e5e7eb"}`,
        borderRadius: 8,
        padding: WRAPPER_PADDING,
        background: "#fff",
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        cursor: "pointer",
        overflow: "hidden",
        position: "relative",
        boxSizing: "border-box",
        transition: "box-shadow 0.2s, border-color 0.2s",
        ...(isSelected && {
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          borderColor: "var(--selected)",
        }),
      }}
    >
      {data && slideHtml ? (
        <div
          style={{
            width: SLIDE_DISPLAY_W,
            height: SLIDE_DISPLAY_H,
            overflow: "hidden",
            position: "relative",
            flexShrink: 0,
            aspectRatio: "16 / 9",
          }}
        >
          <div
            style={{
              width: PREVIEW_WIDTH_PX,
              height: PREVIEW_HEIGHT_PX,
              transform: `scale(${SCALE})`,
              transformOrigin: "0 0",
              position: "absolute",
              left: 0,
              top: 0,
            }}
          >
            <iframe
              title={`${areaName} ${asIs}→${toBe}`}
              srcDoc={slideHtml}
              style={{
                width: PREVIEW_WIDTH_PX,
                height: PREVIEW_HEIGHT_PX,
                border: "none",
                display: "block",
                pointerEvents: "none",
              }}
            />
          </div>
        </div>
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            padding: 8,
          }}
        >
          <span style={{ fontSize: 11, color: "#666" }}>{asIs} → {toBe}</span>
          <span style={{ fontSize: 12, color: "#999" }}>로딩 중...</span>
        </div>
      )}
    </div>
  );
}

export default function CanvasPage() {
  const { areas, loading } = useAreas();
  const [zoom, setZoom] = useState(0.5);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);
  const [cellTransitions, setCellTransitions] = useState<Record<string, CellTransition>>({});
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridSize, setGridSize] = useState({ width: 0, height: 0 });

  const displayAreas = areas.length >= ROWS ? areas.slice(0, ROWS) : [...areas, ...Array(ROWS - areas.length).fill("")];

  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el || loading) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (w > 0 && h > 0) setGridSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
  }, [loading, areas.length]);

  const dragStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const isPanningRef = useRef(false);
  const justPannedRef = useRef(false);

  const handlePanMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      const start = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      dragStartRef.current = start;
      isPanningRef.current = false;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const s = dragStartRef.current;
        if (!s) return;
        const dx = moveEvent.clientX - s.clientX;
        const dy = moveEvent.clientY - s.clientY;
        if (!isPanningRef.current && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
          isPanningRef.current = true;
          setIsPanning(true);
        }
        if (isPanningRef.current) {
          setPan({ x: s.panX + dx, y: s.panY + dy });
        }
      };

      const onMouseUp = () => {
        if (isPanningRef.current) {
          justPannedRef.current = true;
        }
        dragStartRef.current = null;
        isPanningRef.current = false;
        setIsPanning(false);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [pan.x, pan.y]
  );

  const handlePanClickCapture = useCallback((e: React.MouseEvent) => {
    if (justPannedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      justPannedRef.current = false;
    }
  }, []);

  const getCellTransition = useCallback(
    (row: number, col: number): CellTransition => {
      const key = `${row}-${col}`;
      const def = cellTransitions[key];
      if (def) return def;
      return { asIs: DEFAULT_ASIS[col], toBe: DEFAULT_TOBE[col] };
    },
    [cellTransitions]
  );

  const setCellTransition = useCallback((row: number, col: number, t: CellTransition) => {
    setCellTransitions((prev) => ({ ...prev, [`${row}-${col}`]: t }));
  }, []);

  const handleArrow = useCallback(
    (dir: "left" | "right") => {
      if (selected == null) return;
      const { row, col } = selected;
      const cur = getCellTransition(row, col);
      if (dir === "left") {
        if (cur.asIs <= 1) return;
        setCellTransition(row, col, { asIs: cur.asIs - 1, toBe: cur.toBe - 1 });
      } else {
        if (cur.toBe >= 5) return;
        setCellTransition(row, col, { asIs: cur.asIs + 1, toBe: cur.toBe + 1 });
      }
    },
    [selected, getCellTransition, setCellTransition]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selected == null) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleArrow("left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleArrow("right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, handleArrow]);

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {selected != null && editModalOpen && (
        <EditSlideModal
          areaName={displayAreas[selected.row]}
          asIs={getCellTransition(selected.row, selected.col).asIs}
          toBe={getCellTransition(selected.row, selected.col).toBe}
          areas={areas.filter(Boolean)}
          onClose={() => setEditModalOpen(false)}
          onSaved={() => setPreviewKey((k) => k + 1)}
        />
      )}

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <header
          style={{
            padding: "10px 16px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            background: "var(--card)",
          }}
        >
          <span style={{ fontWeight: 600 }}>로드맵 캔버스 (세로: 경영 영역, 가로: 단계 전환)</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
            <button
              type="button"
              aria-label="축소"
              onClick={() => setZoom((z) => Math.max(0.25, z - 0.05))}
              style={{
                width: 28,
                height: 28,
                padding: 0,
                border: "1px solid var(--border)",
                borderRadius: 6,
                background: "var(--card)",
                cursor: "pointer",
                fontSize: 16,
                lineHeight: 1,
                fontWeight: 600,
              }}
            >
              −
            </button>
            <input
              type="range"
              min={0.25}
              max={1.5}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              style={{ width: 100 }}
              aria-label="확대 비율"
            />
            <button
              type="button"
              aria-label="확대"
              onClick={() => setZoom((z) => Math.min(1.5, z + 0.05))}
              style={{
                width: 28,
                height: 28,
                padding: 0,
                border: "1px solid var(--border)",
                borderRadius: 6,
                background: "var(--card)",
                cursor: "pointer",
                fontSize: 16,
                lineHeight: 1,
                fontWeight: 600,
              }}
            >
              +
            </button>
            <span style={{ minWidth: 40, fontWeight: 500 }}>{Math.round(zoom * 100)}%</span>
          </div>
          {selected != null && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              style={{ padding: "6px 12px", border: "1px solid var(--border)", borderRadius: 6 }}
            >
              선택 해제
            </button>
          )}
        </header>

        <div
          ref={containerRef}
          role="region"
          aria-label="캔버스 드래그 영역"
          style={{
            flex: 1,
            overflow: "auto",
            padding: 24,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "flex-start",
            cursor: isPanning ? "grabbing" : "grab",
            userSelect: isPanning ? "none" : "auto",
          }}
          onMouseDown={handlePanMouseDown}
          onClickCapture={handlePanClickCapture}
        >
          {loading ? (
            <p>영역 로딩 중...</p>
          ) : gridSize.width > 0 ? (
            <div
              style={{
                width: gridSize.width * zoom,
                height: gridSize.height * zoom,
                position: "relative",
                flexShrink: 0,
              }}
            >
              <div
                ref={gridRef}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: gridSize.width,
                  height: gridSize.height,
                  transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
                  transformOrigin: "0 0",
                  display: "inline-grid",
                  gridTemplateColumns: `auto repeat(${COLS}, 1fr)`,
                  gridTemplateRows: `auto repeat(${ROWS}, auto)`,
                  gap: 12,
                  alignItems: "center",
                }}
              >
              <div />
              {DEFAULT_ASIS.map((a, i) => (
                <div key={i} style={{ fontSize: 12, fontWeight: 600, color: "#555", textAlign: "center" }}>
                  {a} → {DEFAULT_TOBE[i]}
                </div>
              ))}
              {displayAreas.map((areaName, row) => (
                <React.Fragment key={row}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      padding: "8px 10px",
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 6,
                      minWidth: 100,
                    }}
                  >
                    {areaName || `영역 ${row + 1}`}
                  </div>
                  {Array.from({ length: COLS }, (_, col) => {
                    if (!areaName) {
                      return (
                        <div
                          key={`${row}-${col}`}
                          style={{
                            minWidth: CELL_W,
                            minHeight: CELL_H,
                            background: "var(--border)",
                            borderRadius: 8,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 12,
                            color: "#999",
                          }}
                        >
                          -
                        </div>
                      );
                    }
                    const { asIs, toBe } = getCellTransition(row, col);
                    return (
                      <SlideCell
                        key={`${row}-${col}`}
                        areaName={areaName}
                        asIs={asIs}
                        toBe={toBe}
                        isSelected={selected?.row === row && selected?.col === col}
                        onClick={() => {
                          setSelected({ row, col });
                          setEditModalOpen(true);
                        }}
                        previewKey={previewKey}
                      />
                    );
                  })}
                </React.Fragment>
              ))}
              </div>
            </div>
          ) : (
            <div
              ref={gridRef}
              style={{
                transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
                transformOrigin: "center center",
                display: "inline-grid",
                gridTemplateColumns: `auto repeat(${COLS}, 1fr)`,
                gridTemplateRows: `auto repeat(${ROWS}, auto)`,
                gap: 12,
                alignItems: "center",
              }}
            >
              <div />
              {DEFAULT_ASIS.map((a, i) => (
                <div key={i} style={{ fontSize: 12, fontWeight: 600, color: "#555", textAlign: "center" }}>
                  {a} → {DEFAULT_TOBE[i]}
                </div>
              ))}
              {displayAreas.map((areaName, row) => (
                <React.Fragment key={row}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      padding: "8px 10px",
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 6,
                      minWidth: 100,
                    }}
                  >
                    {areaName || `영역 ${row + 1}`}
                  </div>
                  {Array.from({ length: COLS }, (_, col) => {
                    if (!areaName) {
                      return (
                        <div
                          key={`${row}-${col}`}
                          style={{
                            minWidth: CELL_W,
                            minHeight: CELL_H,
                            background: "var(--border)",
                            borderRadius: 8,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 12,
                            color: "#999",
                          }}
                        >
                          -
                        </div>
                      );
                    }
                    const { asIs, toBe } = getCellTransition(row, col);
                    return (
                      <SlideCell
                        key={`${row}-${col}`}
                        areaName={areaName}
                        asIs={asIs}
                        toBe={toBe}
                        isSelected={selected?.row === row && selected?.col === col}
                        onClick={() => {
                          setSelected({ row, col });
                          setEditModalOpen(true);
                        }}
                        previewKey={previewKey}
                      />
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
