import { NextRequest, NextResponse } from "next/server";
import { getStorefrontProducts } from "@/services/storefront.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";

    if (!q.trim()) {
      return NextResponse.json({ products: [] });
    }

    const { products } = await getStorefrontProducts({
      search: q,
      pageSize: 8,
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Storefront search API error:", error);
    return NextResponse.json({ error: "Failed to perform search" }, { status: 500 });
  }
}

