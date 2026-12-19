/**
 * Transactional SMS Adapter
 * Supports Fast2SMS (FAST2SMS_API_KEY) or Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
 * when SMS_ENABLED === "true".
 */

export interface SmsSendResult {
  success: boolean;
  messageId?: string;
  skipped?: boolean;
  error?: string;
}

function normalizeIndian10Digit(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function sendTransactionalSms(params: {
  phone: string;
  message: string;
}): Promise<SmsSendResult> {
  if (process.env.SMS_ENABLED !== "true") {
    return {
      success: true,
      skipped: true,
      error: "SMS_ENABLED is not true",
    };
  }

  const fast2smsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2smsKey) {
    const clean10 = normalizeIndian10Digit(params.phone);
    if (clean10.length !== 10) {
      return { success: false, error: `Invalid Indian mobile number for SMS: ${params.phone}` };
    }

    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: fast2smsKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: process.env.FAST2SMS_ROUTE?.trim() || "q",
        message: params.message,
        numbers: clean10,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      return?: boolean;
      request_id?: string;
      message?: string[];
    };

    if (!res.ok || data.return === false) {
      return {
        success: false,
        error: `Fast2SMS error (${res.status}): ${data.message?.join(", ") || res.statusText}`,
      };
    }

    return {
      success: true,
      messageId: data.request_id,
    };
  }

  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim();
  if (twilioSid && twilioToken && twilioFrom) {
    const clean10 = normalizeIndian10Digit(params.phone);
    const toNumber = params.phone.startsWith("+") ? params.phone : `+91${clean10}`;
    const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");

    const body = new URLSearchParams({
      To: toNumber,
      From: twilioFrom,
      Body: params.message,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    );

    const data = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
    if (!res.ok) {
      return {
        success: false,
        error: `Twilio error (${res.status}): ${data.message || res.statusText}`,
      };
    }

    return {
      success: true,
      messageId: data.sid,
    };
  }

  return {
    success: true,
    skipped: true,
    error: "No SMS provider credentials configured (FAST2SMS_API_KEY or TWILIO_*)",
  };
}

export function buildOrderSmsText(params: {
  event: "CONFIRMATION" | "DISPATCH" | "DELIVERY";
  orderNumber: string;
  totalAmount?: number;
  trackingNumber?: string;
}): string {
  const { event, orderNumber, totalAmount, trackingNumber } = params;
  if (event === "DISPATCH") {
    return `Toyque: Your order ${orderNumber} has been dispatched!${trackingNumber ? ` Tracking: ${trackingNumber}.` : ""} Track at toyque.in/track-order`;
  }
  if (event === "DELIVERY") {
    return `Toyque: Your order ${orderNumber} has been delivered. Thank you for shopping with us!`;
  }
  const amt = typeof totalAmount === "number" ? ` (Rs.${totalAmount.toFixed(0)})` : "";
  return `Toyque: Your order ${orderNumber}${amt} is confirmed! We will notify you once it is dispatched. Track at toyque.in/track-order`;
}
