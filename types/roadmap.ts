export interface StageData {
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
}

export interface AreaData {
  name: string;
  stages: StageData[];
}

export interface RoadmapData {
  areas: AreaData[];
}

export interface AreaRow {
  id: string;
  name: string;
  sort_order: number;
}

export interface StageRow {
  id: string;
  area_id: string;
  stage: number;
  stage_name: string | null;
  keyword: string | null;
  stage_profile: string | null;
  definition: string | null;
  current_state: string | null;
  growing_pains: string | null;
  checklist_items: string[];
  transition_signals_items: string[];
  activities_items: string[];
}
