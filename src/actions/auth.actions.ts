"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { UserRole } from "@prisma/client";

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please provide a valid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type RegisterCustomerInput = z.infer<typeof registerSchema>;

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
    const normalizedEmail = email.toLowerCase().trim();
    const cleanPhone = phone.trim().replace(/\D/g, "");

    // 1. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return {
        success: false,
        error: "An account with this email already exists. Please sign in.",
      };
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Create User with CUSTOMER role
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

    // 4. Connect or create CRM Customer record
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

