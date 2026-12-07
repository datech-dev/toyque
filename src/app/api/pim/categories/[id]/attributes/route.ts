import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireStaff } from "@/lib/auth";
import {
  getEffectiveCategoryAttributes,
  upsertCategoryAttributeSchema,
} from "@/services/pim-category.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireStaff();
    const { id } = await context.params;
    const attributes = await getEffectiveCategoryAttributes(id);
    return NextResponse.json({ attributes });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load attributes" },
      { status: 400 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const attributes = await upsertCategoryAttributeSchema(id, body.attributes || []);
    return NextResponse.json({ attributes });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update schema" },
      { status: 400 }
    );
  }
}
