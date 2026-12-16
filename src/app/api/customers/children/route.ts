import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import {
  listCustomerChildren,
  createCustomerChild,
} from "@/services/customer-account.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const children = await listCustomerChildren(user.id);
    return NextResponse.json(successResponse(children));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const child = await createCustomerChild(user.id, body);
    return NextResponse.json(successResponse(child), { status: 201 });
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
