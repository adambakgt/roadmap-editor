/**
 * consulting_roadmap의 generate_slide_html과 동일한 HTML 생성 (TypeScript 포팅)
 * Preview API 응답을 받아 슬라이드 전체 HTML 문자열을 반환합니다.
 */

import type { PreviewResponse } from "./preview";

function getAreaIcon(area: string, stage: number): string {
  const iconMap: Record<string, Record<number, string>> = {
    "조직 가치": { 1: "fa-lightbulb", 2: "fa-book", 3: "fa-file-contract", 4: "fa-check-circle", 5: "fa-star" },
    "조직 문화": { 1: "fa-users", 2: "fa-handshake", 3: "fa-comments", 4: "fa-chart-line", 5: "fa-robot" },
    "조직 구조": { 1: "fa-sitemap", 2: "fa-layer-group", 3: "fa-project-diagram", 4: "fa-network-wired", 5: "fa-globe" },
    의사결정: { 1: "fa-user", 2: "fa-comments", 3: "fa-handshake", 4: "fa-chart-line", 5: "fa-robot" },
    "채용・선발": { 1: "fa-user-friends", 2: "fa-user-check", 3: "fa-clipboard-check", 4: "fa-user-shield", 5: "fa-trophy" },
    "교육・성장": { 1: "fa-running", 2: "fa-chalkboard-teacher", 3: "fa-graduation-cap", 4: "fa-user-graduate", 5: "fa-book-reader" },
    "성과 평가": { 1: "fa-star", 2: "fa-chart-bar", 3: "fa-clipboard-list", 4: "fa-tasks", 5: "fa-award" },
    "급여 체계": { 1: "fa-wallet", 2: "fa-money-bill", 3: "fa-coins", 4: "fa-chart-pie", 5: "fa-hand-holding-usd" },
    인센티브: { 1: "fa-gift", 2: "fa-trophy", 3: "fa-medal", 4: "fa-crown", 5: "fa-gem" },
    "R&R 설정": { 1: "fa-user-tag", 2: "fa-id-card", 3: "fa-briefcase", 4: "fa-sitemap", 5: "fa-network-wired" },
    "지식 관리": { 1: "fa-sticky-note", 2: "fa-folder", 3: "fa-database", 4: "fa-sync-alt", 5: "fa-lightbulb" },
    "재무・회계": { 1: "fa-wallet", 2: "fa-file-invoice-dollar", 3: "fa-calculator", 4: "fa-chart-pie", 5: "fa-chart-line" },
  };
  return iconMap[area]?.[stage] ?? "fa-file-alt";
}

function formatBoldText(text: string, context: string): string {
  if (!text) return "";
  const boldStyle =
    context === "growing_pains"
      ? "color: #dc2626; font-weight: 700; background-color: #fef2f2; padding: 2px 4px;"
      : context === "current_state"
        ? "color: #00a86b; font-weight: 700; background-color: #f0fdf4; padding: 2px 4px;"
        : "font-weight: 700;";
  return text.replace(/\*\*(.+?)\*\*/g, (_, m) => `<span style="${boldStyle}">${m}</span>`);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "&#10;");
}

export type GenerateSlideHtmlOptions = {
  /** 웹 미리보기용 크기 (원본 consulting_roadmap은 1280×720) */
  width?: number;
  height?: number;
  /** 편집 모달용: contenteditable + data-edit-key 부여 및 편집 이벤트 스크립트 주입 */
  editable?: boolean;
};

const DEFAULT_SLIDE_WIDTH = 1920;
const DEFAULT_SLIDE_HEIGHT = 1080;

export function generateSlideHtml(
  data: PreviewResponse | null,
  options?: GenerateSlideHtmlOptions
): string {
  if (!data?.stages || data.stages.length < 2) return "";

  const outW = options?.width ?? DEFAULT_SLIDE_WIDTH;
  const outH = options?.height ?? DEFAULT_SLIDE_HEIGHT;
  const editable = options?.editable ?? false;
  const usePreviewSize = outW !== DEFAULT_SLIDE_WIDTH || outH !== DEFAULT_SLIDE_HEIGHT;
  // 원본 consulting_roadmap과 동일: 1280×720에서도 폰트/여백 px 값을 그대로 사용
  const px = (v: number) => `${v}px`;

  const editAttrs = (key: string, initialValue: string) =>
    editable
      ? ` contenteditable="true" data-edit-key="${escapeAttr(key)}" data-initial-value="${escapeAttr(initialValue)}"`
      : "";

  const asIsStage = data.stages[0];
  const toBeStage = data.stages[1];
  const asIsStageNum = asIsStage.stage;
  const toBeStageNum = toBeStage.stage;
  const areaName = data.area ?? "";
  const roadmap = data.roadmap ?? [];

  const stageName = (name: string) => name.replace(/^\d+단계:\s*/, "");

  let roadmapHtml = "";
  for (const item of roadmap) {
    const stageNum = item.stage_number;
    const stageProfile = item.stage_profile ?? "";
    const stageNameVal = stageName(item.stage_name ?? "");
    const displayLabel = (stageProfile || stageNameVal).trim() || stageNameVal;
    const isAsIs = stageNum === asIsStageNum;
    const isToBe = stageNum === toBeStageNum;

    if (isAsIs) {
      roadmapHtml += `
        <div class="flex flex-col items-center" style="display: flex; flex-direction: column; align-items: center; position: relative;">
          <div class="step-circle bg-lime text-navy shadow-md border-2 border-white" style="width: ${px(32)}; height: ${px(32)}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: ${px(14)}; background-color: #c5ff42; color: #091b4c; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 2px solid white; position: relative; z-index: 10;">${stageNum}</div>
          <p class="mt-2 text-sm font-bold text-navy" style="margin-top: ${px(8)}; font-size: ${px(14)}; font-weight: 700; color: #091b4c;">${escapeHtml(displayLabel)}</p>
          <div class="absolute -bottom-6 text-xs text-navy bg-lime px-2 py-0.5 rounded border border-gray-200 shadow-sm font-bold" style="position: absolute; bottom: -${px(24)}; font-size: ${px(12)}; color: #091b4c; background-color: #c5ff42; padding: 2px ${px(8)}; border-radius: ${px(4)}; border: 1px solid #e5e7eb; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); font-weight: 700;">Current</div>
        </div>`;
    } else if (isToBe) {
      roadmapHtml += `
        <div class="flex flex-col items-center" style="display: flex; flex-direction: column; align-items: center; position: relative;">
          <div class="step-circle bg-mint text-navy shadow-md border-2 border-white" style="width: ${px(32)}; height: ${px(32)}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: ${px(14)}; background-color: #00f793; color: #091b4c; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 2px solid white; position: relative; z-index: 10;">${stageNum}</div>
          <p class="mt-2 text-sm font-bold text-navy" style="margin-top: ${px(8)}; font-size: ${px(14)}; font-weight: 700; color: #091b4c;">${escapeHtml(displayLabel)}</p>
          <div class="absolute -bottom-6 text-xs text-navy bg-mint px-2 py-0.5 rounded font-bold shadow-sm border border-gray-200" style="position: absolute; bottom: -${px(24)}; font-size: ${px(12)}; color: #091b4c; background-color: #00f793; padding: 2px ${px(8)}; border-radius: ${px(4)}; font-weight: 700; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); border: 1px solid #e5e7eb;">Target</div>
        </div>`;
    } else {
      roadmapHtml += `
        <div class="flex flex-col items-center opacity-40" style="display: flex; flex-direction: column; align-items: center; opacity: 0.4;">
          <div class="step-circle bg-gray-200 text-gray-500" style="width: ${px(32)}; height: ${px(32)}; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: ${px(14)}; background-color: #e5e7eb; color: #6b7280; position: relative; z-index: 10;">${stageNum}</div>
          <p class="mt-2 text-xs font-medium text-gray-400" style="margin-top: ${px(8)}; font-size: ${px(12)}; font-weight: 500; color: #9ca3af;">${escapeHtml(displayLabel)}</p>
        </div>`;
    }
  }

  const transitionSignals = (asIsStage.transition_signals_items ?? []).slice(0, 3);
  const transitionSignalsHtml = transitionSignals
    .map(
      (item, idx) =>
        `<li style="display: flex; align-items: flex-start; gap: ${px(8)}; font-size: ${px(12)}; color: #4b5563; list-style: none; padding: 0; margin: 0;"><i class="fa-solid fa-check" style="color: #7cb300; margin-top: 2px; font-size: ${px(12)}; flex-shrink: 0;"></i><span${editAttrs(`as-is-transition_signals_${idx}`, item)}>${escapeHtml(item)}</span></li>`
    )
    .join("");

  const activities = (data.action_plan_items ?? asIsStage.activities_items ?? []).slice(0, 3);
  const activitiesHtml = activities
    .map(
      (item, idx) =>
        `<li style="background-color: rgba(255, 255, 255, 0.1); padding: ${px(12)}; border-radius: ${px(4)}; border-left: 4px solid #c5ff42; display: flex; align-items: flex-start; gap: ${px(12)}; list-style: none; margin: 0;"><span style="font-weight: 700; font-size: ${px(16)}; color: white; flex-shrink: 0;">${idx + 1}.</span><span${editAttrs(`as-is-activities_${idx}`, item)} style="font-size: ${px(14)}; color: white; line-height: 1.5; flex: 1;">${escapeHtml(item)}</span></li>`
    )
    .join("");

  const checklist = (toBeStage.checklist_items ?? []).slice(0, 3);
  const checklistHtml = checklist
    .map(
      (item, idx) =>
        `<li style="display: flex; align-items: flex-start; gap: ${px(8)}; font-size: ${px(12)}; color: #4b5563; list-style: none; padding: 0; margin: 0;"><i class="fa-regular fa-square-check" style="color: #00a86b; margin-top: 2px; font-size: ${px(12)};"></i><span${editAttrs(`to-be-checklist_${idx}`, item.replace(/^\d+\.\s*/, ""))}>${escapeHtml(item.replace(/^\d+\.\s*/, ""))}</span></li>`
    )
    .join("");

  // 1280×720일 때 원본처럼 캔버스(패딩 40px 50px) 유지, 내부만 r배 축소
  const containerStyle = usePreviewSize
    ? `width:${outW}px;height:${outH}px;display:flex;flex-direction:column;justify-content:space-between;padding:40px 50px;box-sizing:border-box;position:relative;font-family:'Noto Sans KR',sans-serif;background:#fff;color:#222;margin:0`
    : `width:1920px;height:1080px;display:flex;flex-direction:column;justify-content:space-between;padding:40px 50px;box-sizing:border-box;position:relative;font-family:'Noto Sans KR',sans-serif;background:#fff;color:#222;margin:0 auto`;
  const wrapperStyle = usePreviewSize
    ? `display:block;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,0.15);border-radius:4px;overflow:hidden;width:${outW}px;height:${outH}px;box-sizing:border-box`
    : `display:block;background:#fff;box-shadow:0 4px 20px rgba(0,0,0,0.15);border-radius:4px;overflow:hidden`;

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>슬라이드</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap" rel="stylesheet">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans KR',sans-serif;background:#fff}ul,li{list-style:none!important;padding:0;margin:0}</style>
</head>
<body>
  <div class="slide-preview-item" style="${wrapperStyle}">
    <div class="slide-container" style="${containerStyle}">
      <header style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:${px(24)}">
        <h1 style="font-size:${px(34)};font-weight:700;margin:0;letter-spacing:-0.02em;color:#091b4c"><span style="font-weight:400">기업의 성장 단계에 따른 </span>${escapeHtml(areaName)}<span style="font-weight:400">의 변화</span></h1>
      </header>
      <section style="position:relative;margin-bottom:${px(50)};padding:0 ${px(16)}">
        <div style="position:absolute;top:${px(16)};left:0;right:0;height:2px;background:#e2e8f0;z-index:0"></div>
        <div style="display:flex;justify-content:space-between;position:relative;z-index:10">${roadmapHtml}</div>
      </section>
      <main style="display:flex;flex:1;gap:${px(24)};align-items:stretch;padding-bottom:${px(100)}">
        <article style="flex:1;background:#f2f6ff;border-top:4px solid #c5ff42;padding:${px(20)};border-radius:0 0 ${px(8)} ${px(8)};display:flex;flex-direction:column;position:relative;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1)">
          <div style="position:absolute;top:0;right:0;padding:${px(16)};opacity:0.05"><i class="fa-solid ${getAreaIcon(areaName, asIsStageNum)}" style="font-size:${px(48)};color:#091b4c"></i></div>
          <div style="margin-bottom:${px(16)}">
            <h2${editAttrs("as-is-stage_profile", asIsStage.stage_profile ?? "")} style="color:#7cb300;font-weight:700;font-size:${px(18)};margin-bottom:${px(4)}">${asIsStageNum}단계 | ${escapeHtml(asIsStage.stage_profile ?? "")}</h2>
            <p${editAttrs("as-is-definition", asIsStage.definition ?? "")} style="font-size:${px(14)};line-height:1.5;color:#4b5563;background:#fff;padding:${px(12)};border-radius:${px(4)};border-left:2px solid #c5ff42">${escapeHtml(asIsStage.definition ?? "")}</p>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:${px(16)}">
            <div>
              <div style="display:flex;align-items:center;gap:${px(8)};margin-bottom:${px(8)};color:#dc2626"><i class="fa-solid fa-triangle-exclamation" style="font-size:${px(16)}"></i><span style="font-weight:700;font-size:${px(14)}">성장통 (Growing Pains)</span></div>
              <p${editAttrs("as-is-growing_pains", asIsStage.growing_pains ?? "")} style="font-size:${px(14)};color:#374151;line-height:1.5">${formatBoldText(asIsStage.growing_pains ?? "", "growing_pains")}</p>
            </div>
            <div style="background:#fff;padding:${px(12)};border-radius:${px(4)};border:1px solid #e5e7eb">
              <div style="display:flex;align-items:center;gap:${px(8)};margin-bottom:${px(8)};color:#091b4c"><i class="fa-solid fa-traffic-light" style="color:#ef4444;font-size:${px(16)}"></i><span style="font-weight:700;font-size:${px(14)}">다음 단계 전환 신호</span></div>
              <ul style="display:flex;flex-direction:column;gap:${px(6)}">${transitionSignalsHtml}</ul>
            </div>
          </div>
        </article>
        <article style="width:25%;display:flex;flex-direction:column;justify-content:center;align-items:center;position:relative">
          <div style="background:#005cff;width:100%;padding:${px(20)};border-radius:${px(8)};box-shadow:0 10px 15px -3px rgba(0,0,0,0.1);position:relative;z-index:10;transform:scale(1.05);border:1px solid #60a5fa">
            <div style="position:absolute;top:-${px(12)};left:50%;transform:translateX(-50%);background:#fff;color:#005cff;font-size:${px(12)};font-weight:700;padding:${px(4)} ${px(12)};border-radius:9999px">Action Plan</div>
            <h3 style="color:#fff;font-weight:700;text-align:center;margin-bottom:${px(16)};font-size:${px(18)};border-bottom:1px solid #60a5fa;padding-bottom:${px(8)}">다음 단계로 도약하는<br>핵심 실행 과제</h3>
            <ul style="display:flex;flex-direction:column;gap:${px(16)}">${activitiesHtml}</ul>
          </div>
        </article>
        <article style="flex:1;background:#f2f6ff;border-top:4px solid #00f793;padding:${px(20)};border-radius:0 0 ${px(8)} ${px(8)};display:flex;flex-direction:column;position:relative;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1)">
          <div style="position:absolute;top:0;right:0;padding:${px(16)};opacity:0.05"><i class="fa-solid ${getAreaIcon(areaName, toBeStageNum)}" style="font-size:${px(48)};color:#091b4c"></i></div>
          <div style="margin-bottom:${px(16)}">
            <h2${editAttrs("to-be-stage_profile", toBeStage.stage_profile ?? "")} style="color:#00a86b;font-weight:700;font-size:${px(18)};margin-bottom:${px(4)}">${toBeStageNum}단계 | ${escapeHtml(toBeStage.stage_profile ?? "")}</h2>
            <p${editAttrs("to-be-definition", toBeStage.definition ?? "")} style="font-size:${px(14)};line-height:1.5;color:#4b5563;background:#fff;padding:${px(12)};border-radius:${px(4)};border-left:2px solid #00f793">${escapeHtml(toBeStage.definition ?? "")}</p>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:${px(16)}">
            <div>
              <div style="display:flex;align-items:center;gap:${px(8)};margin-bottom:${px(8)};color:#00a86b"><i class="fa-solid fa-chart-line" style="font-size:${px(16)}"></i><span style="font-weight:700;font-size:${px(14)}">기대 효과 (Current State)</span></div>
              <p${editAttrs("to-be-current_state", toBeStage.current_state ?? "")} style="font-size:${px(14)};color:#374151;line-height:1.5">${formatBoldText(toBeStage.current_state ?? "", "current_state")}</p>
            </div>
            <div style="background:#fff;padding:${px(12)};border-radius:${px(4)};border:1px solid #e5e7eb">
              <div style="display:flex;align-items:center;gap:${px(8)};margin-bottom:${px(8)};color:#091b4c"><i class="fa-solid fa-list-check" style="color:#00a86b;font-size:${px(16)}"></i><span style="font-weight:700;font-size:${px(14)}">안착 확인 체크리스트</span></div>
              <ul style="display:flex;flex-direction:column;gap:${px(6)}">${checklistHtml}</ul>
            </div>
          </div>
        </article>
      </main>
      <footer style="position:absolute;bottom:${px(20)};left:${px(50)};right:${px(50)};border-top:1px solid #e5e7eb;padding-top:${px(12)};display:flex;justify-content:space-between;font-size:${px(12)};color:#9ca3af"><p style="margin:0">Copyright © 2026 Gainge Consulting Group.</p><p style="margin:0">Business Is Love</p></footer>
    </div>
  </div>
  ${
    editable
      ? `<script>
(function(){
  var elms = document.querySelectorAll('[contenteditable="true"][data-edit-key]');
  function send(e) {
    var key = e.target.getAttribute('data-edit-key');
    if (!key) return;
    var value = (e.target.innerText || '').trim();
    try { window.parent.postMessage({ type: 'slide-edit', key: key, value: value }, '*'); } catch (err) {}
  }
  elms.forEach(function(el) {
    el.addEventListener('blur', send);
    var t;
    el.addEventListener('input', function() { clearTimeout(t); t = setTimeout(function() { send({ target: el }); }, 400); });
  });
})();
</script>`
      : ""
  }
</body>
</html>`;
}
