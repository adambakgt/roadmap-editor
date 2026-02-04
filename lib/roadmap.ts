import { getSupabase } from "./supabase";
import type { RoadmapData, AreaData, StageData } from "@/types/roadmap";
import type { AreaRow, StageRow } from "@/types/roadmap";

export async function fetchRoadmapData(): Promise<RoadmapData> {
  const client = getSupabase();
  const { data: areasRows, error: areasError } = await client
    .from("areas")
    .select("id, name, sort_order")
    .order("sort_order");

  if (areasError) throw new Error(areasError.message);
  const areasList = areasRows ?? [];

  const resultAreas: AreaData[] = [];

  for (const areaRow of areasList as AreaRow[]) {
    const { data: stagesRows, error: stagesError } = await client
      .from("stages")
      .select("*")
      .eq("area_id", areaRow.id)
      .order("stage");

    if (stagesError) throw new Error(stagesError.message);
    const stagesList = (stagesRows ?? []) as StageRow[];

    const stages: StageData[] = stagesList.map((s) => ({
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
    }));

    resultAreas.push({ name: areaRow.name ?? "", stages });
  }

  return { areas: resultAreas };
}

export function getAreaByName(data: RoadmapData, areaName: string): AreaData | null {
  const normalized = areaName.replace(/\s+/g, "").replace(/\//g, "");
  for (const area of data.areas) {
    const areaNorm = area.name.replace(/\s+/g, "").replace(/\//g, "");
    if (areaNorm === normalized || area.name === areaName) return area;
  }
  return null;
}

export function getStageData(area: AreaData | null, stage: number): StageData | null {
  if (!area) return null;
  return area.stages.find((s) => s.stage === stage) ?? null;
}

function normalizeName(name: string): string {
  return name.replace(/\s+/g, "").replace(/\//g, "");
}

/** Fetch stage rows (with id) for an area by name. Used for editing and PATCH. */
export async function fetchStageRowsByAreaName(areaName: string): Promise<StageRow[]> {
  const client = getSupabase();
  const { data: areasRows, error: areasError } = await client
    .from("areas")
    .select("id, name")
    .order("sort_order");

  if (areasError) throw new Error(areasError.message);
  const list = (areasRows ?? []) as { id: string; name: string }[];
  const areaRow = list.find(
    (a) => normalizeName(a.name) === normalizeName(areaName) || a.name === areaName
  );
  if (!areaRow) return [];

  const { data: stagesRows, error: stagesError } = await client
    .from("stages")
    .select("*")
    .eq("area_id", areaRow.id)
    .order("stage");

  if (stagesError) throw new Error(stagesError.message);
  return (stagesRows ?? []) as StageRow[];
}

/** Update one stage row by id. */
export async function updateStageById(
  id: string,
  patch: Partial<{
    stage_name: string | null;
    keyword: string | null;
    stage_profile: string | null;
    definition: string | null;
    current_state: string | null;
    growing_pains: string | null;
    checklist_items: string[];
    transition_signals_items: string[];
    activities_items: string[];
  }>
): Promise<StageRow> {
  const client = getSupabase();
  const { data, error } = await client
    .from("stages")
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as StageRow;
}
