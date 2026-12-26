import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { createCampaign, listCampaigns } from "@/services/coupon-management.service";

export async function GET() {
  try {
    await requireAdmin();
    const campaigns = await listCampaigns();
    return NextResponse.json(successResponse(campaigns));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const campaign = await createCampaign(body, admin.id);
    return NextResponse.json(successResponse(campaign), { status: 201 });
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
