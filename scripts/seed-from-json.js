/**
 * examples/all_areas_5stages_new.json 을 읽어 Supabase areas, stages 테이블에 INSERT 합니다.
 * Node 16+ 에서 실행: node scripts/seed-from-json.js [json 경로]
 */
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(process.cwd(), ".env.local") });
require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("Missing env: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  console.error("Set them in .env.local and run npm run seed again.");
  process.exit(1);
}

const { createClient } = require("@supabase/supabase-js");
const supabase = createClient(url, key);

function loadJson(filePath) {
  const resolved = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error("File not found: " + resolved);
  }
  return JSON.parse(fs.readFileSync(resolved, "utf-8"));
}

async function main() {
  const jsonPath =
    process.argv[2] ||
    path.join(process.cwd(), "..", "examples", "all_areas_5stages_new.json");

  console.log("Loading JSON from:", path.resolve(jsonPath));
  const data = loadJson(jsonPath);
  const areas = data.areas || [];
  if (areas.length === 0) {
    console.log("No areas in JSON. Exit.");
    return;
  }

  const truncateFirst = process.argv.includes("--truncate");
  if (truncateFirst) {
    console.log("Truncating stages and areas...");
    await supabase.from("stages").delete().gte("id", "00000000-0000-0000-0000-000000000000");
    await supabase.from("areas").delete().gte("id", "00000000-0000-0000-0000-000000000000");
  }

  for (let i = 0; i < areas.length; i++) {
    const area = areas[i];
    const name = (area.name && area.name.trim()) || "영역 " + (i + 1);
    const { data: insertedArea, error: areaError } = await supabase
      .from("areas")
      .insert({ name, sort_order: i })
      .select("id")
      .single();

    if (areaError) {
      if (areaError.code === "23505") {
        const { data: existing } = await supabase
          .from("areas")
          .select("id")
          .eq("name", name)
          .single();
        if (existing) {
          console.log('Area "' + name + '" already exists, inserting stages...');
          for (const s of area.stages || []) {
            await supabase.from("stages").insert({
              area_id: existing.id,
              stage: s.stage,
              stage_name: s.stage_name || null,
              keyword: s.keyword || null,
              stage_profile: s.stage_profile || null,
              definition: s.definition || null,
              current_state: s.current_state || null,
              growing_pains: s.growing_pains || null,
              checklist_items: Array.isArray(s.checklist_items) ? s.checklist_items : [],
              transition_signals_items: Array.isArray(s.transition_signals_items)
                ? s.transition_signals_items
                : [],
              activities_items: Array.isArray(s.activities_items) ? s.activities_items : [],
            });
          }
        }
      } else {
        console.error("Area insert error:", areaError.message);
      }
      continue;
    }

    if (!insertedArea || !insertedArea.id) {
      console.error("No area id returned for", name);
      continue;
    }

    for (const s of area.stages || []) {
      await supabase.from("stages").insert({
        area_id: insertedArea.id,
        stage: s.stage,
        stage_name: s.stage_name || null,
        keyword: s.keyword || null,
        stage_profile: s.stage_profile || null,
        definition: s.definition || null,
        current_state: s.current_state || null,
        growing_pains: s.growing_pains || null,
        checklist_items: Array.isArray(s.checklist_items) ? s.checklist_items : [],
        transition_signals_items: Array.isArray(s.transition_signals_items)
          ? s.transition_signals_items
          : [],
        activities_items: Array.isArray(s.activities_items) ? s.activities_items : [],
      });
    }
    console.log("Inserted area: " + name + " (" + (area.stages || []).length + " stages)");
  }

  console.log("Seed done.");
}

main().catch(function (e) {
  console.error(e);
  process.exit(1);
});
