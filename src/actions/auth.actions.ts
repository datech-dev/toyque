"use server";

import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/services/audit.service";
import { strongPasswordSchema } from "@/lib/password";
import { validateEmailWithMx } from "@/lib/email-validation";

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please provide a valid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  password: strongPasswordSchema,
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: strongPasswordSchema,
});

const confirmResetSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
  newPassword: strongPasswordSchema,
});

export type RegisterCustomerInput = z.infer<typeof registerSchema>;

function hashResetCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

async function deliverResetCode(params: {
  email: string;
  phone: string | null;
  name: string;
  code: string;
}): Promise<{ delivered: boolean; channel?: "email" | "whatsapp" }> {
  // 1. Try Resend Email if configured
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "Ruha Aura <no-reply@ruhaaura.com>";
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.email],
          subject: "Ruha Aura — Password Reset Verification Code",
          text: `Hello ${params.name},\n\nYour Ruha Aura password reset code is: ${params.code}\n\nThis code expires in 15 minutes. If you did not request a reset, you can safely ignore this message.`,
        }),
      });
      if (res.ok) {
        return { delivered: true, channel: "email" };
      }
    } catch (err) {
      console.error("Resend password reset email error:", err);
    }
  }

  // 2. Fall back to WhatsApp Cloud API if configured and user has a phone number
  if (params.phone) {
    const cleanPhone = params.phone.replace(/\D/g, "");
    const targetPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    const settingsRows = await prisma.businessSetting.findMany({
      where: {
        key: { in: ["whatsapp_enabled", "whatsapp_access_token", "whatsapp_phone_number_id"] },
      },
    });
    const map = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));
    const waEnabled = map.whatsapp_enabled === "true" || process.env.WHATSAPP_ENABLED === "true";
    const waToken = map.whatsapp_access_token || process.env.WHATSAPP_ACCESS_TOKEN;
    const waPhoneId = map.whatsapp_phone_number_id || process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (waEnabled && waToken && waPhoneId && targetPhone.length >= 10) {
      try {
        const res = await fetch(`https://graph.facebook.com/v21.0/${waPhoneId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: targetPhone,
            type: "text",
            text: {
              body: `Ruha Aura password reset code: ${params.code}. Valid for 15 minutes. Do not share this code with anyone.`,
            },
          }),
        });
        if (res.ok) {
          return { delivered: true, channel: "whatsapp" };
        }
      } catch (err) {
        console.error("WhatsApp password reset delivery error:", err);
      }
    }
  }

  return { delivered: false };
}

export async function registerCustomerAction(input: RegisterCustomerInput) {
  try {
    const validated = registerSchema.safeParse(input);
    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Invalid registration data",
      };
    }

    const { fullName, email, phone, password } = validated.data;
    const emailCheck = await validateEmailWithMx(email);
    if (!emailCheck.valid) {
      return {
        success: false,
        error: emailCheck.error || "Please provide a valid email address with active mail servers.",
      };
    }

    const normalizedEmail = emailCheck.normalizedEmail;
    const cleanPhone = phone.trim().replace(/\D/g, "");

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return {
        success: false,
        error: "An account with this email already exists. Please sign in.",
      };
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: fullName.trim(),
        phone: cleanPhone,
        hashedPassword,
        role: UserRole.CUSTOMER,
        isActive: true,
        tokenVersion: 1,
      },
    });

    const existingCustomer = await prisma.customer.findUnique({
      where: { phone: cleanPhone },
    });

    if (!existingCustomer) {
      await prisma.customer.create({
        data: {
          fullName: fullName.trim(),
          phone: cleanPhone,
          email: normalizedEmail,
          transactionalOptIn: true,
          marketingOptIn: false,
        },
      });
    } else if (!existingCustomer.email) {
      await prisma.customer.update({
        where: { id: existingCustomer.id },
        data: { email: normalizedEmail },
      });
    }

    return {
      success: true,
      data: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
      },
    };
  } catch (err: unknown) {
    console.error("Customer registration error:", err);
    return {
      success: false,
      error: "Failed to create account. Please try again.",
    };
  }
}

export async function changeOwnPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}) {
  try {
    const currentUser = await requireAuth();
    const parsed = changePasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid password input.",
      };
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: currentUser.id },
      select: { id: true, hashedPassword: true },
    });

    if (!dbUser) {
      return { success: false, error: "User account not found." };
    }

    const isCurrentValid = await bcrypt.compare(
      parsed.data.currentPassword,
      dbUser.hashedPassword
    );
    if (!isCurrentValid) {
      return { success: false, error: "Current password is incorrect." };
    }

    if (parsed.data.currentPassword === parsed.data.newPassword) {
      return {
        success: false,
        error: "New password must be different from your current password.",
      };
    }

    const hashedPassword = await bcrypt.hash(parsed.data.newPassword, 12);

    await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        hashedPassword,
        tokenVersion: { increment: 1 },
      },
    });

    await logAudit({
      userId: currentUser.id,
      action: "update",
      entityType: "user_password",
      entityId: currentUser.id,
      newValue: { passwordChanged: true },
    });

    return { success: true };
  } catch (err: unknown) {
    console.error("Change password error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update password.",
    };
  }
}

export async function requestPasswordResetAction(email: string) {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    if (!z.string().email().safeParse(normalizedEmail).success) {
      return { success: false, error: "Please enter a valid email address." };
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true, name: true, phone: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return {
        success: true,
        deliveryConfigured: true,
        message:
          "If an active account matches that email, a 6-digit verification code has been sent.",
      };
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const settingKey = `password_reset:${user.id}`;
    const payload = {
      hash: hashResetCode(code),
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    };

    await prisma.businessSetting.upsert({
      where: { key: settingKey },
      update: { value: JSON.stringify(payload), group: "security" },
      create: { key: settingKey, value: JSON.stringify(payload), group: "security" },
    });

    const delivery = await deliverResetCode({
      email: user.email,
      phone: user.phone,
      name: user.name,
      code,
    });

    if (!delivery.delivered) {
      await prisma.businessSetting.delete({ where: { key: settingKey } }).catch(() => {});
      return {
        success: true,
        deliveryConfigured: false,
        message:
          "Automated reset email/WhatsApp delivery is not configured yet. Staff/Customers can ask the Store Owner or Admin to reset their password in Dashboard → Staff & RBAC.",
      };
    }

    return {
      success: true,
      deliveryConfigured: true,
      channel: delivery.channel,
      message: `A 6-digit reset code has been sent via ${
        delivery.channel === "whatsapp" ? "WhatsApp" : "Email"
      }. It expires in 15 minutes.`,
    };
  } catch (err: unknown) {
    console.error("Request password reset error:", err);
    return {
      success: false,
      error: "Could not process password reset request. Please try again.",
    };
  }
}

export async function confirmPasswordResetAction(input: {
  email: string;
  code: string;
  newPassword: string;
}) {
  try {
    const parsed = confirmResetSchema.safeParse({
      ...input,
      email: input.email.toLowerCase().trim(),
    });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid reset request.",
      };
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return { success: false, error: "Invalid or expired verification code." };
    }

    const settingKey = `password_reset:${user.id}`;
    const record = await prisma.businessSetting.findUnique({
      where: { key: settingKey },
    });

    if (!record) {
      return { success: false, error: "No active reset code found. Request a new code." };
    }

    const stored = JSON.parse(record.value) as {
      hash: string;
      expiresAt: number;
      attempts: number;
    };

    if (Date.now() > stored.expiresAt) {
      await prisma.businessSetting.delete({ where: { key: settingKey } }).catch(() => {});
      return { success: false, error: "Verification code expired. Please request a new one." };
    }

    if (stored.attempts >= 5) {
      await prisma.businessSetting.delete({ where: { key: settingKey } }).catch(() => {});
      return { success: false, error: "Too many invalid attempts. Request a new code." };
    }

    const expectedBuf = Buffer.from(stored.hash, "utf-8");
    const providedBuf = Buffer.from(hashResetCode(parsed.data.code), "utf-8");
    const isMatch =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isMatch) {
      await prisma.businessSetting.update({
        where: { key: settingKey },
        data: { value: JSON.stringify({ ...stored, attempts: stored.attempts + 1 }) },
      });
      return { success: false, error: "Invalid verification code." };
    }

    const hashedPassword = await bcrypt.hash(parsed.data.newPassword, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          hashedPassword,
          tokenVersion: { increment: 1 },
        },
      }),
      prisma.businessSetting.delete({
        where: { key: settingKey },
      }),
    ]);

    await logAudit({
      userId: user.id,
      action: "update",
      entityType: "user_password_reset",
      entityId: user.id,
      newValue: { resetViaCode: true },
    });

    return { success: true };
  } catch (err: unknown) {
    console.error("Confirm password reset error:", err);
    return {
      success: false,
      error: "Failed to reset password. Please try again.",
    };
  }
}

export async function updateOwnProfileAction(input: {
  name: string;
  email: string;
}) {
  try {
    const currentUser = await requireAuth();
    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      return { success: false, error: "Display name must be at least 2 characters." };
    }

    const emailCheck = await validateEmailWithMx(input.email);
    if (!emailCheck.valid) {
      return {
        success: false,
        error: emailCheck.error || "Please provide a valid email address.",
      };
    }

    const normalizedEmail = emailCheck.normalizedEmail;
    const existing = await prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        id: { not: currentUser.id },
      },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: "Another account is already using this email address.",
      };
    }

    const emailChanged = normalizedEmail !== currentUser.email.toLowerCase();

    await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        name: cleanName,
        email: normalizedEmail,
        tokenVersion: { increment: 1 },
      },
    });

    await logAudit({
      userId: currentUser.id,
      action: "update",
      entityType: "user_profile",
      entityId: currentUser.id,
      newValue: { name: cleanName, email: normalizedEmail, emailChanged },
    });

    return { success: true, emailChanged };
  } catch (err: unknown) {
    console.error("Update profile error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update profile.",
    };
  }
}
