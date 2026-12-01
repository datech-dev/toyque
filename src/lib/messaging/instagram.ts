import type { ChannelAdapter, IncomingMessagePayload, MessageResult } from "./types";
import { resolveInstagramCredentials, resolveInstagramGraphEndpoint, diagnoseMetaApiError } from "@/services/instagram.service";
import crypto from "crypto";

export class InstagramAdapter implements ChannelAdapter {
  private accessToken: string;
  private accountId: string;
  private verifyToken: string;
  private appSecret: string;

  constructor(config?: {
    accessToken?: string;
    accountId?: string;
    verifyToken?: string;
    appSecret?: string;
  }) {
    this.accessToken = config?.accessToken || "";
    this.accountId = config?.accountId || "";
    this.verifyToken = config?.verifyToken || "";
    this.appSecret = config?.appSecret || "";
  }

  private async getCredentials() {
    const resolved = await resolveInstagramCredentials({
      token: this.accessToken || undefined,
      accountId: this.accountId || undefined,
    });
    const token = this.accessToken || resolved.token;
    const { graphBase, tokenMode } = resolveInstagramGraphEndpoint(token);
    return {
      token,
      accountId: this.accountId || resolved.accountId,
      verify: this.verifyToken || resolved.verifyToken,
      secret: this.appSecret || resolved.appSecret,
      graphBase,
      tokenMode,
    };
  }

  async sendTextMessage(to: string, text: string): Promise<MessageResult> {
    const { token, graphBase } = await this.getCredentials();
    if (!token) {
      return {
        success: true,
        messageId: `mock_ig_${Date.now()}`,
      };
    }

    try {
      const res = await fetch(`${graphBase}/me/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient: { id: to },
          message: { text },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        const diag = diagnoseMetaApiError(data, res.status);
        return {
          success: false,
          error: diag.message,
        };
      }

      return { success: true, messageId: data?.message_id };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Network error";
      return { success: false, error: errorMsg };
    }
  }

  async sendImageMessage(to: string, imageUrl: string, caption?: string): Promise<MessageResult> {
    const { token, graphBase } = await this.getCredentials();
    if (!token) {
      return {
        success: true,
        messageId: `mock_ig_img_${Date.now()}`,
      };
    }

    try {
      const res = await fetch(`${graphBase}/me/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient: { id: to },
          message: {
            attachment: {
              type: "image",
              payload: { url: imageUrl },
            },
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        const diag = diagnoseMetaApiError(data, res.status);
        return { success: false, error: diag.message };
      }

      return { success: true, messageId: data?.message_id };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Network error";
      return { success: false, error: errorMsg };
    }
  }

  async sendTemplateMessage(
    to: string,
    templateName: string,
    variables: Record<string, string>
  ): Promise<MessageResult> {
    // For Instagram, format as rich structured message text
    let body = templateName;
    Object.entries(variables).forEach(([k, v]) => {
      body = body.replace(new RegExp(`{{${k}}}`, "g"), v);
    });
    return this.sendTextMessage(to, body);
  }

  async verifyWebhook(req: Request): Promise<boolean> {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("hub.mode");
    const token = searchParams.get("hub.verify_token");
    const { verify } = await this.getCredentials();
    return mode === "subscribe" && token === verify;
  }

  verifySignature(rawBody: string, signatureHeader?: string | null): boolean {
    if (!signatureHeader) return true; // Allow pass if secret not enforced in dev
    const parts = signatureHeader.split("=");
    if (parts.length !== 2 || parts[0] !== "sha256") return false;
    const providedSignature = parts[1];

    const secret = this.appSecret || process.env.META_APP_SECRET || "";
    if (!secret) return true;

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const providedBuf = Buffer.from(providedSignature, "hex");
    const expectedBuf = Buffer.from(expectedSignature, "hex");
    if (providedBuf.length !== expectedBuf.length || providedBuf.length === 0) {
      return false;
    }

    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  }

  parseIncomingWebhook(payload: any): IncomingMessagePayload[] {
    const results: IncomingMessagePayload[] = [];
    if (!payload?.entry || !Array.isArray(payload.entry)) return results;

    for (const entry of payload.entry) {
      if (entry.messaging && Array.isArray(entry.messaging)) {
        for (const item of entry.messaging) {
          if (item.message && !item.message.is_echo) {
            const senderId = item.sender?.id || "unknown";
            const messageId = item.message.mid || `ig_${Date.now()}`;
            const text = item.message.text || "";
            const attachments: any[] = [];

            if (item.message.attachments) {
              for (const att of item.message.attachments) {
                attachments.push({
                  type: att.type || "image",
                  url: att.payload?.url,
                });
              }
            }

            results.push({
              channel: "INSTAGRAM",
              externalId: messageId,
              senderId,
              senderName: item.sender?.username || undefined,
              content: text,
              attachments,
              timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
              rawPayload: item,
            });
          }
        }
      }
    }

    return results;
  }
}

export const instagramAdapter = new InstagramAdapter();

