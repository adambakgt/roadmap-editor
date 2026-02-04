import { NextRequest, NextResponse } from "next/server";
import { buildPreview } from "@/lib/preview";

export async function GET(request: NextRequest) {
  const area = request.nextUrl.searchParams.get("area");
  const asIs = request.nextUrl.searchParams.get("asIs");
  const toBe = request.nextUrl.searchParams.get("toBe");
  if (!area || asIs == null || toBe == null) {
    return NextResponse.json(
      { detail: "area, asIs, toBe 쿼리 필요" },
      { status: 400 }
    );
  }
  const asIsNum = parseInt(asIs, 10);
  const toBeNum = parseInt(toBe, 10);
  if (isNaN(asIsNum) || isNaN(toBeNum) || asIsNum < 1 || asIsNum > 5 || toBeNum < 1 || toBeNum > 5) {
    return NextResponse.json({ detail: "asIs, toBe는 1~5" }, { status: 400 });
  }
  try {
    const result = await buildPreview(area, asIsNum, toBeNum);
    if (!result) {
      return NextResponse.json(
        { detail: "영역 또는 단계 데이터를 찾을 수 없습니다." },
        { status: 404 }
      );
    }
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { detail: "미리보기 데이터를 가져오는 중 오류 발생" },
      { status: 500 }
    );
  }
}
