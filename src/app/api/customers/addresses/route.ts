import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import {
  listCustomerAddresses,
  createCustomerAddress,
} from "@/services/customer-account.service";

export async function GET() {
  try {
    const user = await requireAuth();
    const addresses = await listCustomerAddresses(user.id);
    return NextResponse.json(successResponse(addresses));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const address = await createCustomerAddress(user.id, body);
    return NextResponse.json(successResponse(address), { status: 201 });
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
