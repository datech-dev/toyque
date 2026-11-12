import { NextRequest, NextResponse } from "next/server";
import { createStorefrontOrder, StorefrontOrderCreationInput } from "@/services/storefront.service";

export async function POST(request: NextRequest) {
  try {
    const body: StorefrontOrderCreationInput = await request.json();

    if (!body.customer || !body.customer.fullName || !body.customer.phone) {
      return NextResponse.json(
        { error: "Customer name and mobile number are required." },
        { status: 400 }
      );
    }

    if (!body.customer.line1 || !body.customer.city || !body.customer.pincode) {
      return NextResponse.json(
        { error: "Complete delivery address with PIN code is required." },
        { status: 400 }
      );
    }

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: "No products in order bag." },
        { status: 400 }
      );
    }

    const orderResult = await createStorefrontOrder(body);

    return NextResponse.json(orderResult);
  } catch (error: any) {
    console.error("Storefront order creation error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process order. Please try again." },
      { status: 400 }
    );
  }
}

