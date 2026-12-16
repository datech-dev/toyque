import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import {
  updateCustomerAddress,
  deleteCustomerAddress,
} from "@/services/customer-account.service";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const body = await request.json();
    const address = await updateCustomerAddress(user.id, id, body);
    return NextResponse.json(successResponse(address));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const result = await deleteCustomerAddress(user.id, id);
    return NextResponse.json(successResponse(result));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
