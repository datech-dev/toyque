import { NextRequest, NextResponse } from "next/server";
import { errorResponse, RateLimitError, successResponse } from "@/lib/errors";
import { checkPersistentRateLimit, getClientIp } from "@/lib/rate-limiter";
import { registerCustomerAccount } from "@/services/customer-account.service";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(`register:${ip}`, 10, 15 * 60);
    if (!rate.allowed) {
      throw new RateLimitError("Too many registration attempts. Please try again later.");
    }

    const body = await request.json();
    const customer = await registerCustomerAccount(body);
    return NextResponse.json(successResponse(customer), { status: 201 });
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
