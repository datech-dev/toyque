/**
 * Transactional Email Adapter (Resend API)
 * Configured via RESEND_API_KEY and optional RESEND_FROM_EMAIL.
 */

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  skipped?: boolean;
  error?: string;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      success: true,
      skipped: true,
      error: "RESEND_API_KEY not configured",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "Toyque <orders@toyque.com>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      success: false,
      error: `Resend API error (${res.status}): ${errText || res.statusText}`,
    };
  }

  const data = (await res.json().catch(() => ({}))) as { id?: string };
  return {
    success: true,
    messageId: data.id,
  };
}

export function buildOrderEmailContent(params: {
  event: "CONFIRMATION" | "DISPATCH" | "DELIVERY";
  orderNumber: string;
  customerName?: string;
  totalAmount?: number;
  courier?: string;
  trackingNumber?: string;
}): { subject: string; html: string } {
  const { event, orderNumber, customerName, totalAmount, courier, trackingNumber } =
    params;
  const greeting = customerName ? `Hi ${customerName},` : "Hi,";
  const siteUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://toyque.com";
  const trackUrl = `${siteUrl}/track-order`;

  if (event === "DISPATCH") {
    return {
      subject: `Your Toyque order ${orderNumber} has been dispatched!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e2251;">
          <h2 style="margin-bottom: 8px;">Order Dispatched</h2>
          <p>${greeting}</p>
          <p>Great news! Your Toyque order <strong>${orderNumber}</strong> has been packed and handed over to our courier partner.</p>
          ${courier ? `<p><strong>Courier:</strong> ${courier}</p>` : ""}
          ${trackingNumber ? `<p><strong>Tracking / AWB Number:</strong> ${trackingNumber}</p>` : ""}
          <p style="margin-top: 20px;">
            <a href="${trackUrl}" style="background: #ffc93c; color: #1e2251; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold;">Track Your Order</a>
          </p>
          <p style="font-size: 12px; color: #666; margin-top: 24px;">Need help? Email toyque@outlook.com or WhatsApp +91 63810 67878.</p>
        </div>
      `,
    };
  }

  if (event === "DELIVERY") {
    return {
      subject: `Your Toyque order ${orderNumber} has been delivered!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e2251;">
          <h2 style="margin-bottom: 8px;">Order Delivered</h2>
          <p>${greeting}</p>
          <p>Your Toyque order <strong>${orderNumber}</strong> has been delivered. We hope your little one enjoys it!</p>
          <p style="font-size: 12px; color: #666; margin-top: 24px;">Need help? Email toyque@outlook.com or WhatsApp +91 63810 67878.</p>
        </div>
      `,
    };
  }

  return {
    subject: `Order Confirmed: ${orderNumber} | Toyque`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e2251;">
        <h2 style="margin-bottom: 8px;">Thank you for your Toyque order!</h2>
        <p>${greeting}</p>
        <p>We have received your payment and confirmed your order <strong>${orderNumber}</strong>.</p>
        ${typeof totalAmount === "number" ? `<p><strong>Total Paid:</strong> ₹${totalAmount.toFixed(2)}</p>` : ""}
        <p>We will notify you via email and SMS as soon as your parcel is dispatched.</p>
        <p style="margin-top: 20px;">
          <a href="${trackUrl}" style="background: #ffc93c; color: #1e2251; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold;">Track Your Order</a>
        </p>
        <p style="font-size: 12px; color: #666; margin-top: 24px;">Need help? Email toyque@outlook.com or WhatsApp +91 63810 67878.</p>
      </div>
    `,
  };
}
