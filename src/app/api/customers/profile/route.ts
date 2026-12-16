import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import {
  getCustomerProfile,
  updateCustomerProfile,
} from "@/services/customer-account.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const profile = await getCustomerProfile(user.id);
    return NextResponse.json(successResponse(profile));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const updated = await updateCustomerProfile(user.id, body);
    return NextResponse.json(successResponse(updated));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
