import { fetchRoadmapData, getAreaByName, getStageData } from "./roadmap";
import type { RoadmapData } from "@/types/roadmap";

export interface PreviewStage {
  stage: number;
  stage_profile: string;
  definition?: string;
  current_state?: string;
  growing_pains?: string;
  checklist_items?: string[];
  transition_signals_items?: string[];
  activities_items?: string[];
}

export interface PreviewResponse {
  roadmap: { stage_number: number; stage_name: string; stage_profile: string }[];
  area: string;
  action_plan_items: string[];
  stages: PreviewStage[];
}

export async function buildPreview(
  areaName: string,
  asIs: number,
  toBe: number
): Promise<PreviewResponse | null> {
  const data = await fetchRoadmapData();
  const areaData = getAreaByName(data, decodeURIComponent(areaName));
  if (!areaData) return null;

  const asIsStage = getStageData(areaData, asIs);
  const toBeStage = getStageData(areaData, toBe);
  if (!asIsStage || !toBeStage) return null;

  const actionPlanStageNum = toBe >= 2 ? toBe - 1 : 1;
  const actionPlanStage = getStageData(areaData, actionPlanStageNum);
  const action_plan_items = actionPlanStage?.activities_items ?? [];

  const roadmap = areaData.stages.map((s) => ({
    stage_number: s.stage,
    stage_name: s.stage_name,
    stage_profile: s.stage_profile,
  }));

  return {
    roadmap,
    area: areaData.name,
    action_plan_items,
    stages: [
      {
        stage: asIs,
        stage_profile: asIsStage.stage_profile,
        definition: asIsStage.definition,
        growing_pains: asIsStage.growing_pains,
        transition_signals_items: asIsStage.transition_signals_items,
        activities_items: asIsStage.activities_items,
      },
      {
        stage: toBe,
        stage_profile: toBeStage.stage_profile,
        definition: toBeStage.definition,
        current_state: toBeStage.current_state,
        growing_pains: toBeStage.growing_pains,
        checklist_items: toBeStage.checklist_items,
      },
    ],
  };
}
