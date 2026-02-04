-- Run this in Supabase Dashboard > SQL Editor
-- Creates areas and stages tables for roadmap data (compatible with all_areas_5stages_new.json)

CREATE TABLE IF NOT EXISTS areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id UUID NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
  stage INT NOT NULL CHECK (stage >= 1 AND stage <= 5),
  stage_name TEXT,
  keyword TEXT,
  stage_profile TEXT,
  definition TEXT,
  current_state TEXT,
  growing_pains TEXT,
  checklist_items JSONB NOT NULL DEFAULT '[]',
  transition_signals_items JSONB NOT NULL DEFAULT '[]',
  activities_items JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (area_id, stage)
);

CREATE INDEX IF NOT EXISTS idx_stages_area_id ON stages(area_id);
CREATE INDEX IF NOT EXISTS idx_areas_sort_order ON areas(sort_order);

ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE stages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "areas_select_all" ON areas FOR SELECT USING (true);
CREATE POLICY "stages_select_all" ON stages FOR SELECT USING (true);

-- Allow updates for stages (e.g. when using anon key; service_role bypasses RLS)
CREATE POLICY "stages_update_all" ON stages FOR UPDATE USING (true) WITH CHECK (true);
