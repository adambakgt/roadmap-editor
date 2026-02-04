import { NextResponse } from "next/server";
import { fetchRoadmapData } from "@/lib/roadmap";

export async function GET() {
  try {
    const data = await fetchRoadmapData();
    const areas = data.areas.map((a) => ({ name: a.name }));
    return NextResponse.json({ areas });
  } catch (e) {
    return NextResponse.json(
      { detail: "영역 목록을 가져오는 중 오류 발생" },
      { status: 500 }
    );
  }
}
