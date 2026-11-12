import { NextRequest, NextResponse } from "next/server";
import { subscribeNewsletter } from "@/services/storefront.service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const result = await subscribeNewsletter(email);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Newsletter API error:", error);
    return NextResponse.json(
      { error: error?.message || "Subscription could not be processed" },
      { status: 400 }
    );
  }
}

