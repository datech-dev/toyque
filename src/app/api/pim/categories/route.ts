import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireStaff } from "@/lib/auth";
import {
  createPimCategory,
  getPimCategoriesTree,
} from "@/services/pim-category.service";

export async function GET() {
  try {
    await requireStaff();
    const categories = await getPimCategoriesTree();
    return NextResponse.json({ categories });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unauthorized" },
      { status: 401 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const category = await createPimCategory({
      name: body.name,
      code: body.code,
      description: body.description,
      parentId: body.parentId,
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create category" },
      { status: 400 }
    );
  }
}
