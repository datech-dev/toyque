import { NextRequest, NextResponse } from "next/server";
import { errorResponse, RateLimitError, successResponse, ValidationError } from "@/lib/errors";
import { checkPersistentRateLimit, getClientIp } from "@/lib/rate-limiter";

interface PostalApiPostOffice {
  Name: string;
  District: string;
  State: string;
  Country: string;
  Block?: string;
  Division?: string;
  Region?: string;
  BranchType?: string;
}

interface PostalApiResponseItem {
  Status: string;
  Message: string;
  PostOffice: PostalApiPostOffice[] | null;
}

/**
 * Lookup Indian PIN code location details using the India Post Postal PIN Code API.
 * Gracefully handles invalid PIN codes and upstream service unavailability.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ pincode: string }> }
) {
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(`pincode:${ip}`, 60, 60);
    if (!rate.allowed) {
      throw new RateLimitError("Too many PIN code lookups. Please wait a moment.");
    }

    const { pincode: rawPincode } = await context.params;
    const pincode = rawPincode.trim();

    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      throw new ValidationError("Please enter a valid 6-digit Indian PIN code.");
    }

    let payload: PostalApiResponseItem[] | null = null;
    try {
      const response = await fetch(
        `https://api.postalpincode.in/pincode/${pincode}`,
        {
          signal: AbortSignal.timeout(5000),
          headers: { Accept: "application/json" },
          next: { revalidate: 86400 },
        }
      );

      if (response.ok) {
        payload = (await response.json()) as PostalApiResponseItem[];
      }
    } catch (fetchError) {
      console.warn("India Post PIN code lookup unavailable:", fetchError);
      return NextResponse.json(
        {
          success: true,
          data: {
            pincode,
            found: false,
            serviceUnavailable: true,
            message:
              "PIN code lookup service is temporarily unavailable. Please enter city, district, and state manually.",
          },
        },
        { status: 200 }
      );
    }

    const first = Array.isArray(payload) ? payload[0] : null;
    const postOffices = first?.PostOffice;

    if (!first || first.Status !== "Success" || !postOffices || postOffices.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "PINCODE_NOT_FOUND",
            message: "No postal location found for this PIN code. Please verify or enter details manually.",
          },
        },
        { status: 404 }
      );
    }

    const primary = postOffices[0];
    const cityCandidate =
      primary.Block && primary.Block !== "NA"
        ? primary.Block
        : primary.Division && primary.Division !== "NA"
          ? primary.Division
          : primary.District;

    return NextResponse.json(
      successResponse({
        pincode,
        found: true,
        city: cityCandidate,
        district: primary.District,
        state: primary.State,
        country: primary.Country || "India",
        postOffices: postOffices.slice(0, 10).map((po) => ({
          name: po.Name,
          block: po.Block || null,
          district: po.District,
          state: po.State,
        })),
      })
    );
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
