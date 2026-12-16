import { NextRequest, NextResponse } from "next/server";
import { changeOwnPasswordAction } from "@/actions/auth.actions";
import { requireAuth } from "@/lib/auth";
import { errorResponse, successResponse, ValidationError } from "@/lib/errors";

export async function PUT(request: NextRequest) {
  try {
    await requireAuth();
    const body = await request.json();
    const res = await changeOwnPasswordAction({
      currentPassword: String(body?.currentPassword || ""),
      newPassword: String(body?.newPassword || ""),
    });

    if (!res.success) {
      throw new ValidationError(res.error || "Failed to update password.");
    }

    return NextResponse.json(successResponse({ passwordUpdated: true }));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
