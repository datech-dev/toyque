"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  createStaffUser,
  updateStaffRole,
  toggleStaffStatus,
  resetStaffPassword,
  CreateStaffUserInput,
} from "@/services/staff.service";
import { strongPasswordSchema } from "@/lib/password";
import { validateEmailWithMx } from "@/lib/email-validation";

export async function createStaffUserAction(data: CreateStaffUserInput) {
  try {
    const actor = await requireAdmin();

    if (!data.email || !data.name || !data.password) {
      return { success: false, error: "Email, Name, and Password are required" };
    }

    if (data.role === UserRole.OWNER && actor.role !== UserRole.OWNER) {
      return { success: false, error: "Only an Owner can create another Owner account." };
    }

    const emailCheck = await validateEmailWithMx(data.email);
    if (!emailCheck.valid) {
      return {
        success: false,
        error: emailCheck.error || "Please provide a valid email address with active MX records.",
      };
    }

    const passwordCheck = strongPasswordSchema.safeParse(data.password);
    if (!passwordCheck.success) {
      return {
        success: false,
        error: passwordCheck.error.issues[0]?.message || "Password does not meet strength requirements.",
      };
    }

    const user = await createStaffUser({ ...data, email: emailCheck.normalizedEmail }, actor.id);
    revalidatePath("/staff");
    return { success: true, user };
  } catch (error) {
    console.error("Error creating staff user:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create staff user",
    };
  }
}

export async function updateStaffRoleAction(userId: string, role: UserRole) {
  try {
    const actor = await requireAdmin();

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if ((target?.role === UserRole.OWNER || role === UserRole.OWNER) && actor.role !== UserRole.OWNER) {
      return { success: false, error: "Only an Owner can assign or modify Owner roles." };
    }

    const user = await updateStaffRole(userId, role, actor.id);
    revalidatePath("/staff");
    return { success: true, user };
  } catch (error) {
    console.error("Error updating staff role:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update role",
    };
  }
}

export async function toggleStaffStatusAction(userId: string, isActive: boolean) {
  try {
    const actor = await requireAdmin();

    if (userId === actor.id && !isActive) {
      return { success: false, error: "You cannot deactivate your own active account." };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (target?.role === UserRole.OWNER && actor.role !== UserRole.OWNER) {
      return { success: false, error: "Only an Owner can modify another Owner account." };
    }

    const user = await toggleStaffStatus(userId, isActive, actor.id);
    revalidatePath("/staff");
    return { success: true, user };
  } catch (error) {
    console.error("Error toggling staff status:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update status",
    };
  }
}

export async function resetStaffPasswordAction(userId: string, newPassword: string) {
  try {
    const actor = await requireAdmin();

    const parsed = strongPasswordSchema.safeParse(newPassword);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Password does not meet strength requirements.",
      };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!target) {
      return { success: false, error: "User account not found." };
    }
    if (target.role === UserRole.OWNER && actor.role !== UserRole.OWNER) {
      return { success: false, error: "Only an Owner can reset an Owner account password." };
    }

    await resetStaffPassword(userId, parsed.data, actor.id);
    revalidatePath("/staff");
    return { success: true };
  } catch (error) {
    console.error("Error resetting staff password:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to reset password.",
    };
  }
}
