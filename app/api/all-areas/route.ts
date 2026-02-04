import { NextResponse } from "next/server";
import { fetchRoadmapData } from "@/lib/roadmap";

export async function GET() {
  try {
    const data = await fetchRoadmapData();
    const areas_data = data.areas.map((area) => ({
      name: area.name,
      stages: area.stages.map((s) => ({
        stage: s.stage,
        stage_profile: s.stage_profile,
      })),
    }));
    return NextResponse.json({ areas: areas_data });
  } catch (e) {
    return NextResponse.json(
      { detail: "전체 영역 데이터를 가져오는 중 오류 발생" },
      { status: 500 }
    );
  }
}
