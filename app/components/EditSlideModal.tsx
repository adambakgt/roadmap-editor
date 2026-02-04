"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { generateSlideHtml } from "@/lib/slide-html";
import {
  PREVIEW_WIDTH_PX,
  PREVIEW_HEIGHT_PX,
} from "@/lib/slide-constants";

type PreviewData = {
  roadmap: { stage_number: number; stage_name: string; stage_profile: string }[];
  area: string;
  action_plan_items: string[];
  stages: { stage: number; stage_profile: string; definition?: string; growing_pains?: string; transition_signals_items?: string[]; activities_items?: string[]; current_state?: string; checklist_items?: string[] }[];
} | null;

export type StageFormRow = {
  id: string;
  stage: number;
  stage_name: string;
  keyword: string;
  stage_profile: string;
  definition: string;
  current_state: string;
  growing_pains: string;
  checklist_items: string[];
  transition_signals_items: string[];
  activities_items: string[];
};

type Props = {
  areaName: string;
  asIs: number;
  toBe: number;
  /** 모달 내 왼쪽 영역 선택 메뉴에 표시할 목록 (없으면 영역 선택 UI 비표시) */
  areas?: string[];
  onClose: () => void;
  onSaved?: () => void;
};

const SLIDE_OPTIONS: { asIs: number; toBe: number }[] = [
  { asIs: 1, toBe: 2 },
  { asIs: 2, toBe: 3 },
  { asIs: 3, toBe: 4 },
  { asIs: 4, toBe: 5 },
];

export function EditSlideModal({ areaName: initialAreaName, asIs, toBe, areas = [], onClose, onSaved }: Props) {
  const [currentAreaName, setCurrentAreaName] = useState(initialAreaName);
  const [currentAsIs, setCurrentAsIs] = useState(asIs);
  const [currentToBe, setCurrentToBe] = useState(toBe);
  const [stages, setStages] = useState<StageFormRow[]>([]);
  const [previewData, setPreviewData] = useState<PreviewData>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewCacheRef = useRef<Map<string, PreviewData>>(new Map());

  const slideIndex = SLIDE_OPTIONS.findIndex((s) => s.asIs === currentAsIs && s.toBe === currentToBe);
  const canGoPrev = slideIndex > 0;
  const canGoNext = slideIndex >= 0 && slideIndex < SLIDE_OPTIONS.length - 1;

  const goPrev = useCallback(() => {
    if (!canGoPrev) return;
    const prev = SLIDE_OPTIONS[slideIndex - 1];
    setCurrentAsIs(prev.asIs);
    setCurrentToBe(prev.toBe);
  }, [canGoPrev, slideIndex]);

  const goNext = useCallback(() => {
    if (!canGoNext) return;
    const next = SLIDE_OPTIONS[slideIndex + 1];
    setCurrentAsIs(next.asIs);
    setCurrentToBe(next.toBe);
  }, [canGoNext, slideIndex]);

  // 모달이 열릴 때 또는 부모가 다른 영역으로 열었을 때 초기 동기화
  useEffect(() => {
    setCurrentAreaName(initialAreaName);
  }, [initialAreaName]);

  useEffect(() => {
    setCurrentAsIs(asIs);
    setCurrentToBe(toBe);
  }, [asIs, toBe]);

  // 영역 변경 시 이전 슬라이드 비우기 (잘못된 내용 표시 방지)
  useEffect(() => {
    setPreviewData(null);
  }, [currentAreaName]);

  useEffect(() => {
    setError(null);
    setLoading(true);
    const params = new URLSearchParams({ area: currentAreaName });
    fetch(`/api/area-stages?${params}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("조회 실패"))))
      .then((data: { stages: StageFormRow[] }) => {
        setStages(data.stages ?? []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "로드 실패"))
      .finally(() => setLoading(false));
  }, [currentAreaName]);

  // 현재 슬라이드 표시: 캐시 우선, 없으면 4개 병렬 요청 중 해당 슬라이드 도착 시 표시
  useEffect(() => {
    if (!currentAreaName || currentAsIs < 1 || currentToBe > 5) return;
    const key = `${currentAreaName}|${currentAsIs}|${currentToBe}`;
    const cached = previewCacheRef.current.get(key);
    if (cached) {
      setPreviewData(cached);
      return;
    }
    // 새 영역이면 4개 슬라이드 모두 병렬 요청 (화살표 클릭 시 즉시 표시용)
    const needFetch = SLIDE_OPTIONS.map((opt) => ({
      ...opt,
      key: `${currentAreaName}|${opt.asIs}|${opt.toBe}`,
    })).filter(({ key: k }) => !previewCacheRef.current.has(k));

    if (needFetch.length === 0) {
      setPreviewData(previewCacheRef.current.get(key) ?? null);
      return;
    }

    const cancelledRef = { current: false };
    needFetch.forEach(({ asIs, toBe, key: k }) => {
      const q = new URLSearchParams({
        area: currentAreaName,
        asIs: String(asIs),
        toBe: String(toBe),
      });
      fetch(`/api/preview?${q}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelledRef.current) return;
          if (data) previewCacheRef.current.set(k, data);
          if (asIs === currentAsIs && toBe === currentToBe) setPreviewData(data);
        })
        .catch(() => {
          if (!cancelledRef.current && asIs === currentAsIs && toBe === currentToBe) setPreviewData(null);
        });
    });
    return () => {
      cancelledRef.current = true;
    };
  }, [currentAreaName, currentAsIs, currentToBe]);

  const slideHtml = useMemo(
    () =>
      previewData
        ? generateSlideHtml(previewData, {
            editable: true,
            width: PREVIEW_WIDTH_PX,
            height: PREVIEW_HEIGHT_PX,
          })
        : "",
    [previewData]
  );

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [previewContainerSize, setPreviewContainerSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0]?.contentRect ?? { width: 0, height: 0 };
      setPreviewContainerSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading]);

  const fitScale = useMemo(() => {
    const { width, height } = previewContainerSize;
    if (width <= 0 || height <= 0) return 0.375;
    return Math.min(width / PREVIEW_WIDTH_PX, height / PREVIEW_HEIGHT_PX);
  }, [previewContainerSize]);

  const asIsRow = stages.find((s) => s.stage === currentAsIs);
  const toBeRow = stages.find((s) => s.stage === currentToBe);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showCloseConfirmDialog, setShowCloseConfirmDialog] = useState(false);

  const patchStage = useCallback(
    (stageNum: number, patch: Partial<StageFormRow>) => {
      setStages((prev) =>
        prev.map((s) => (s.stage === stageNum ? { ...s, ...patch } : s))
      );
    },
    []
  );

  // iframe contenteditable 편집 시 postMessage 수신 → stages 동기화
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.type !== "slide-edit" || typeof d.key !== "string") return;
      const key = d.key as string;
      const value = typeof d.value === "string" ? d.value : "";

      const stripStagePrefix = (s: string) =>
        s.replace(/^\d+단계\s*\|\s*/, "").trim();

      const updateArray = (
        stageNum: number,
        field: "checklist_items" | "transition_signals_items" | "activities_items",
        idx: number,
        val: string
      ) => {
        setStages((prev) =>
          prev.map((s) => {
            if (s.stage !== stageNum) return s;
            const arr = [...(s[field] ?? [])];
            while (arr.length <= idx) arr.push("");
            arr[idx] = val;
            return { ...s, [field]: arr };
          })
        );
      };

      let didUpdate = false;
      if (key === "as-is-definition") {
        patchStage(currentAsIs, { definition: value });
        didUpdate = true;
      } else if (key === "as-is-growing_pains") {
        patchStage(currentAsIs, { growing_pains: value });
        didUpdate = true;
      } else if (key === "as-is-stage_profile") {
        patchStage(currentAsIs, { stage_profile: stripStagePrefix(value) });
        didUpdate = true;
      } else if (key.startsWith("as-is-transition_signals_")) {
        const idx = parseInt(key.replace("as-is-transition_signals_", ""), 10);
        if (!Number.isNaN(idx)) {
          updateArray(currentAsIs, "transition_signals_items", idx, value);
          didUpdate = true;
        }
      } else if (key.startsWith("as-is-activities_")) {
        const idx = parseInt(key.replace("as-is-activities_", ""), 10);
        if (!Number.isNaN(idx)) {
          updateArray(currentAsIs, "activities_items", idx, value);
          didUpdate = true;
        }
      } else if (key === "to-be-definition") {
        patchStage(currentToBe, { definition: value });
        didUpdate = true;
      } else if (key === "to-be-current_state") {
        patchStage(currentToBe, { current_state: value });
        didUpdate = true;
      } else if (key === "to-be-stage_profile") {
        patchStage(currentToBe, { stage_profile: stripStagePrefix(value) });
        didUpdate = true;
      } else if (key.startsWith("to-be-checklist_")) {
        const idx = parseInt(key.replace("to-be-checklist_", ""), 10);
        if (!Number.isNaN(idx)) {
          updateArray(currentToBe, "checklist_items", idx, value);
          didUpdate = true;
        }
      }
      if (didUpdate) setHasUnsavedChanges(true);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [currentAsIs, currentToBe, patchStage]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setError(null);
    const toUpdate: StageFormRow[] = [asIsRow, toBeRow].filter(
      (r): r is StageFormRow => r != null
    );
    try {
      for (const row of toUpdate) {
        const res = await fetch("/api/stages", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: row.id,
            stage_name: row.stage_name || null,
            keyword: row.keyword || null,
            stage_profile: row.stage_profile || null,
            definition: row.definition || null,
            current_state: row.current_state || null,
            growing_pains: row.growing_pains || null,
            checklist_items: row.checklist_items,
            transition_signals_items: row.transition_signals_items,
            activities_items: row.activities_items,
          }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.detail ?? "저장 실패");
        }
      }
      setHasUnsavedChanges(false);
      onSaved?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장 실패");
    } finally {
      setSaving(false);
    }
  }, [asIsRow, toBeRow, onSaved, onClose]);

  const handleCloseRequest = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowCloseConfirmDialog(true);
      return;
    }
    onClose();
  }, [hasUnsavedChanges, onClose]);

  const handleCloseWithoutSave = useCallback(() => {
    setShowCloseConfirmDialog(false);
    onClose();
  }, [onClose]);

  const handleCloseAfterSave = useCallback(async () => {
    setShowCloseConfirmDialog(false);
    await handleSave();
  }, [handleSave]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 24,
      }}
      onClick={(e) => e.target === e.currentTarget && handleCloseRequest()}
    >
      {showCloseConfirmDialog && (
        <div
          id="close-confirm-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-confirm-title"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1001,
          }}
          onClick={(e) => e.target === e.currentTarget && setShowCloseConfirmDialog(false)}
        >
          <div
            style={{
              background: "white",
              borderRadius: 8,
              padding: 24,
              maxWidth: 400,
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p id="close-confirm-title" style={{ margin: "0 0 20px", fontSize: 15, lineHeight: 1.5, color: "#333" }}>
              수정된 내용이 있습니다. 저장하지 않은 변경사항이 있습니다. 저장하시겠습니까?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setShowCloseConfirmDialog(false)}
                style={{
                  padding: "8px 16px",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  background: "#fff",
                  cursor: "pointer",
                  fontSize: 14,
                }}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleCloseWithoutSave}
                style={{
                  padding: "8px 16px",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  background: "#fff",
                  cursor: "pointer",
                  fontSize: 14,
                }}
              >
                저장하지 않고 닫기
              </button>
              <button
                type="button"
                onClick={handleCloseAfterSave}
                disabled={saving || !asIsRow || !toBeRow}
                style={{
                  padding: "8px 16px",
                  border: "none",
                  borderRadius: 6,
                  background: "var(--selected)",
                  color: "#fff",
                  cursor: saving || !asIsRow || !toBeRow ? "not-allowed" : "pointer",
                  fontSize: 14,
                }}
              >
                {saving ? "저장 중…" : "저장 후 닫기"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-slide-title"
        style={{
          background: "var(--card)",
          borderRadius: 12,
          maxWidth: 1800,
          width: "98%",
          minHeight: "90vh",
          maxHeight: "98vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span
                className="edit-mode-chip"
                id="edit-slide-title"
                role="heading"
                aria-level={2}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "4px 10px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--selected)",
                  background: "rgba(0, 92, 255, 0.1)",
                  border: "1px solid rgba(0, 92, 255, 0.3)",
                  borderRadius: 9999,
                  letterSpacing: "0.02em",
                }}
              >
                편집 모드
              </span>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
                {currentAreaName}
              </h2>
              <div className="preview-modal-pagination" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  className="modal-page-btn"
                  onClick={goPrev}
                  disabled={!canGoPrev}
                  title="이전 단계"
                  aria-label="이전 단계"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <span style={{ fontSize: 14, fontWeight: 500, color: "#374151", minWidth: 36, textAlign: "center" }}>
                  {slideIndex >= 0 ? `${slideIndex + 1} / ${SLIDE_OPTIONS.length}` : `${currentAsIs} / ${currentToBe}`}
                </span>
                <button
                  type="button"
                  className="modal-page-btn"
                  onClick={goNext}
                  disabled={!canGoNext}
                  title="다음 단계"
                  aria-label="다음 단계"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#666" }}>
              미리보기에서 텍스트를 클릭해 직접 수정한 뒤 저장 버튼을 누르면 데이터베이스에 반영됩니다.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              id="modal-save-btn"
              className="modal-save-btn"
              onClick={handleSave}
              disabled={saving || !asIsRow || !toBeRow || !hasUnsavedChanges}
              style={{
                padding: "8px 16px",
                border: "none",
                borderRadius: 6,
                background: "var(--selected)",
                color: "#fff",
                fontSize: 14,
                fontWeight: 500,
                cursor: saving || !asIsRow || !toBeRow || !hasUnsavedChanges ? "not-allowed" : "pointer",
                opacity: hasUnsavedChanges ? 1 : 0.6,
              }}
            >
              {saving ? "저장 중…" : "저장하기"}
            </button>
            <button
              type="button"
              className="modal-close-btn"
              onClick={handleCloseRequest}
              title="닫기"
              aria-label="닫기"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </header>

        {error && (
          <div
            style={{
              padding: "10px 20px",
              background: "#fdd",
              color: "#c00",
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>
          {areas.length > 0 && (
            <aside
              style={{
                width: 110,
                flexShrink: 0,
                borderRight: "1px solid var(--border)",
                background: "var(--card)",
                padding: 10,
                overflowY: "auto",
                fontSize: 12,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 8, color: "#555" }}>
                영역 선택
              </div>
              {areas.map((name) => (
                <button
                  key={name}
                  type="button"
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "6px 8px",
                    marginBottom: 4,
                    textAlign: "left",
                    border: "1px solid var(--border)",
                    borderRadius: 4,
                    background: currentAreaName === name ? "var(--selected)" : "transparent",
                    color: currentAreaName === name ? "#fff" : "inherit",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                  onClick={() => setCurrentAreaName(name)}
                >
                  {name}
                </button>
              ))}
            </aside>
          )}

          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 }}>
        {/* 영역 로딩 중에는 로딩 문구만, 아니면 미리보기 영역을 항상 렌더해 레이아웃·크기 유지 */}
        {loading ? (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#e8e8e8",
              color: "#666",
              fontSize: 14,
            }}
          >
            영역 데이터 로딩 중…
          </div>
        ) : (
          <div
            style={{
              flex: 1,
              minHeight: 0,
              width: "100%",
              padding: 0,
              background: "#e8e8e8",
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              justifyContent: "stretch",
            }}
          >
            <div
              ref={previewContainerRef}
              style={{
                flex: 1,
                minHeight: 0,
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {previewData && slideHtml ? (
                <div
                  style={{
                    width: Math.round(PREVIEW_WIDTH_PX * fitScale),
                    height: Math.round(PREVIEW_HEIGHT_PX * fitScale),
                    flexShrink: 0,
                    position: "relative",
                    overflow: "hidden",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                    borderRadius: 4,
                    background: "#fff",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: PREVIEW_WIDTH_PX,
                      height: PREVIEW_HEIGHT_PX,
                      transform: `scale(${fitScale})`,
                      transformOrigin: "0 0",
                    }}
                  >
                    <iframe
                      title="슬라이드 미리보기 (직접 편집 가능)"
                      srcDoc={slideHtml}
                      style={{
                        width: PREVIEW_WIDTH_PX,
                        height: PREVIEW_HEIGHT_PX,
                        border: "none",
                        display: "block",
                        pointerEvents: "auto",
                      }}
                    />
                  </div>
                </div>
              ) : (
                <span style={{ color: "#666", fontSize: 14 }}>슬라이드 로딩 중…</span>
              )}
            </div>
          </div>
        )}

          </div>
        </div>
      </div>
    </div>
  );
}
