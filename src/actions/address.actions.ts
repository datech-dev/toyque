"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const addressSchema = z.object({
  recipientName: z.string().min(2, "Recipient name must be at least 2 characters"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  line1: z.string().min(5, "Address line 1 must be at least 5 characters"),
  line2: z.string().optional(),
  city: z.string().min(2, "City name must be at least 2 characters"),
  state: z.string().min(2, "State must be at least 2 characters"),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Please enter a valid 6-digit Indian PIN code"),
  isDefault: z.boolean().optional(),
});

export type AddressInput = z.infer<typeof addressSchema>;

/**
 * Resolve the authenticated Customer record for the active session.
 */
async function getAuthenticatedCustomer() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, phone: true, name: true },
  });
  if (!user) return null;

  // Find customer by email or phone
  let customer = await prisma.customer.findFirst({
    where: {
      OR: [
        ...(user.email ? [{ email: user.email }] : []),
        ...(user.phone ? [{ phone: user.phone }] : []),
      ],
    },
  });

  // If customer CRM record missing, create one linked to this user
  if (!customer && user.phone) {
    customer = await prisma.customer.create({
      data: {
        fullName: user.name,
        email: user.email,
        phone: user.phone,
        transactionalOptIn: true,
      },
    });
  }

  return customer;
}

/**
 * Fetch all saved delivery addresses for the authenticated customer.
 */
export async function getSavedAddressesAction() {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return { success: false, addresses: [], error: "Authentication required" };
  }

  const addresses = await prisma.customerAddress.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return { success: true, addresses, data: addresses };
}

/**
 * Create a new saved delivery address.
 */
export async function createSavedAddressAction(input: AddressInput) {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return { success: false, error: "Please sign in to save an address" };
  }

  const validated = addressSchema.safeParse(input);
  if (!validated.success) {
    return { success: false, error: validated.error.issues[0]?.message || "Invalid address data" };
  }

  const data = validated.data;

  // If set as default or this is the first address, ensure single default
  const existingCount = await prisma.customerAddress.count({
    where: { customerId: customer.id },
  });

  const shouldBeDefault = data.isDefault || existingCount === 0;

  const newAddress = await prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId: customer.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.create({
      data: {
        customerId: customer.id,
        recipientName: data.recipientName.trim(),
        phone: data.phone.trim(),
        line1: data.line1.trim(),
        line2: data.line2?.trim() || null,
        city: data.city.trim(),
        state: data.state.trim(),
        pincode: data.pincode.trim(),
        isDefault: shouldBeDefault,
      },
    });
  });

  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: true, address: newAddress };
}

/**
 * Update an existing address with strict ownership validation.
 */
export async function updateSavedAddressAction(addressId: string, input: AddressInput) {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return { success: false, error: "Authentication required" };
  }

  const validated = addressSchema.safeParse(input);
  if (!validated.success) {
    return { success: false, error: validated.error.issues[0]?.message || "Invalid address data" };
  }

  // Enforce ownership: address must belong to this customer
  const existing = await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });

  if (!existing) {
    return { success: false, error: "Address not found or unauthorized access" };
  }

  const data = validated.data;

  const updatedAddress = await prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId: customer.id, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.update({
      where: { id: addressId },
      data: {
        recipientName: data.recipientName.trim(),
        phone: data.phone.trim(),
        line1: data.line1.trim(),
        line2: data.line2?.trim() || null,
        city: data.city.trim(),
        state: data.state.trim(),
        pincode: data.pincode.trim(),
        isDefault: data.isDefault ?? existing.isDefault,
      },
    });
  });

  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: true, address: updatedAddress };
}

/**
 * Delete a saved delivery address with strict customer ownership verification.
 */
export async function deleteSavedAddressAction(addressId: string) {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return { success: false, error: "Authentication required" };
  }

  const existing = await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });

  if (!existing) {
    return { success: false, error: "Address not found or unauthorized access" };
  }

  await prisma.customerAddress.delete({
    where: { id: addressId },
  });

  // If deleted address was default, promote newest address if any exist
  if (existing.isDefault) {
    const nextAddress = await prisma.customerAddress.findFirst({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
    });
    if (nextAddress) {
      await prisma.customerAddress.update({
        where: { id: nextAddress.id },
        data: { isDefault: true },
      });
    }
  }

  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: true };
}

/**
 * Set an existing address as the default address.
 */
export async function setDefaultAddressAction(addressId: string) {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return { success: false, error: "Authentication required" };
  }

  const existing = await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });

  if (!existing) {
    return { success: false, error: "Address not found or unauthorized access" };
  }

  await prisma.$transaction([
    prisma.customerAddress.updateMany({
      where: { customerId: customer.id, isDefault: true },
      data: { isDefault: false },
    }),
    prisma.customerAddress.update({
      where: { id: addressId },
      data: { isDefault: true },
    }),
  ]);

  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: true };
}
