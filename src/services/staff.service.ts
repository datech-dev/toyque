import { prisma } from "@/lib/prisma";
import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { logAudit } from "./audit.service";

/**
 * Staff Administration & User Management Service for Ruha Aura
 */

export interface StaffFilterInput {
  role?: UserRole;
  search?: string;
  isActive?: boolean;
}

export interface CreateStaffUserInput {
  email: string;
  name: string;
  phone?: string;
  password: string;
  role?: UserRole;
}

export async function getStaffList(filters: StaffFilterInput = {}) {
  const { role, search, isActive } = filters;

  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(typeof isActive === "boolean" ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
      tokenVersion: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  return users;
}

export async function createStaffUser(data: CreateStaffUserInput, actorId: string) {
  const { email, name, phone, password, role = UserRole.STAFF } = data;

  const existing = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (existing) {
    throw new Error("A user account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name,
      phone: phone || null,
      hashedPassword,
      role,
      tokenVersion: 1,
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await logAudit({
    userId: actorId,
    action: "create",
    entityType: "staff",
    entityId: user.id,
    newValue: { email: user.email, name: user.name, role: user.role },
  });

  return user;
}

export async function updateStaffRole(userId: string, role: UserRole, actorId: string) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      role,
      tokenVersion: { increment: 1 }, // Invalidate active sessions
    },
  });

  await logAudit({
    userId: actorId,
    action: "update",
    entityType: "staff",
    entityId: userId,
    newValue: { role },
  });

  return user;
}

export async function toggleStaffStatus(userId: string, isActive: boolean, actorId: string) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      isActive,
      tokenVersion: { increment: 1 }, // Invalidate active sessions
    },
  });

  await logAudit({
    userId: actorId,
    action: "update",
    entityType: "staff",
    entityId: userId,
    newValue: { isActive },
  });

  return user;
}

export async function resetStaffPassword(
  userId: string,
  newPassword: string,
  actorId: string
) {
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      hashedPassword,
      tokenVersion: { increment: 1 },
    },
    select: { id: true, email: true, role: true },
  });

  await logAudit({
    userId: actorId,
    action: "update",
    entityType: "staff_password_reset",
    entityId: userId,
    newValue: { resetByAdmin: true },
  });

  return user;
}
