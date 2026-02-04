import { NextRequest, NextResponse } from "next/server";
import { updateStageById } from "@/lib/roadmap";

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "JSON 본문 필요" }, { status: 400 });
  }
  const o = body as Record<string, unknown>;
  const id = typeof o.id === "string" ? o.id : null;
  if (!id) {
    return NextResponse.json({ detail: "id 필요" }, { status: 400 });
  }
  const patch: Record<string, unknown> = {};
  if (o.stage_name !== undefined) patch.stage_name = o.stage_name;
  if (o.keyword !== undefined) patch.keyword = o.keyword;
  if (o.stage_profile !== undefined) patch.stage_profile = o.stage_profile;
  if (o.definition !== undefined) patch.definition = o.definition;
  if (o.current_state !== undefined) patch.current_state = o.current_state;
  if (o.growing_pains !== undefined) patch.growing_pains = o.growing_pains;
  if (Array.isArray(o.checklist_items)) patch.checklist_items = o.checklist_items;
  if (Array.isArray(o.transition_signals_items))
    patch.transition_signals_items = o.transition_signals_items;
  if (Array.isArray(o.activities_items)) patch.activities_items = o.activities_items;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ detail: "수정할 필드 없음" }, { status: 400 });
  }
  try {
    const updated = await updateStageById(id, patch as Parameters<typeof updateStageById>[1]);
    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json(
      { detail: e instanceof Error ? e.message : "단계 업데이트 실패" },
      { status: 500 }
    );
  }
}
