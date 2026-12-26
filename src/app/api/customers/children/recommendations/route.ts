import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { getRecommendationsForChild } from "@/services/recommendation.service";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(request.url);
    const childId = searchParams.get("childId") || undefined;
    const rawLimit = Number(searchParams.get("limit") || "8");
    const limit = Number.isFinite(rawLimit)
      ? Math.min(20, Math.max(1, Math.floor(rawLimit)))
      : 8;

    const result = await getRecommendationsForChild(user.id, childId, limit);
    return NextResponse.json(successResponse(result));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
