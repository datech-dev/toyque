import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { getCustomerOffersDashboard } from "@/services/promotion-engine.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const offers = await getCustomerOffersDashboard(user.id);
    return NextResponse.json(successResponse(offers));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
