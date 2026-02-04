import { NextRequest, NextResponse } from "next/server";
import { fetchStageRowsByAreaName } from "@/lib/roadmap";

export async function GET(request: NextRequest) {
  const area = request.nextUrl.searchParams.get("area");
  if (!area) {
    return NextResponse.json({ detail: "area 쿼리 필요" }, { status: 400 });
  }
  try {
    const rows = await fetchStageRowsByAreaName(decodeURIComponent(area));
    return NextResponse.json({
      stages: rows.map((s) => ({
        id: s.id,
        stage: s.stage,
        stage_name: s.stage_name ?? "",
        keyword: s.keyword ?? "",
        stage_profile: s.stage_profile ?? "",
        definition: s.definition ?? "",
        current_state: s.current_state ?? "",
        growing_pains: s.growing_pains ?? "",
        checklist_items: Array.isArray(s.checklist_items) ? s.checklist_items : [],
        transition_signals_items: Array.isArray(s.transition_signals_items)
          ? s.transition_signals_items
          : [],
        activities_items: Array.isArray(s.activities_items) ? s.activities_items : [],
      })),
    });
  } catch (e) {
    return NextResponse.json(
      { detail: e instanceof Error ? e.message : "영역 단계 조회 실패" },
      { status: 500 }
    );
  }
}
