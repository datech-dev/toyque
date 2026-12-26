import bcrypt from "bcryptjs";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  calculateChildAge,
  getChildAgeSegment,
  getBirthdayMonth,
} from "@/lib/child-age";
import { validateEmailWithMx } from "@/lib/email-validation";
import {
  AuthenticationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  customerRegisterSchema,
  customerProfileUpdateSchema,
  customerChildSchema,
  structuredAddressSchema,
  normalizeMobileNumber,
  type CustomerRegisterInput,
  type CustomerProfileUpdateInput,
  type CustomerChildInput,
  type StructuredAddressInput,
} from "@/lib/validations/customer-account";
import { logAudit } from "@/services/audit.service";

export function composeAddressLines(data: {
  houseFlatNumber: string;
  buildingName?: string | null;
  street: string;
  locality: string;
  landmark?: string | null;
}) {
  const line1Parts = [
    data.houseFlatNumber.trim(),
    data.buildingName?.trim() || null,
    data.street.trim(),
  ].filter(Boolean);

  const line2Parts = [
    data.locality.trim(),
    data.landmark?.trim() ? `Near ${data.landmark.trim()}` : null,
  ].filter(Boolean);

  return {
    line1: line1Parts.join(", "),
    line2: line2Parts.length > 0 ? line2Parts.join(", ") : null,
  };
}

export function formatSerializedAddress(addr: {
  id: string;
  customerId: string;
  recipientName: string;
  phone: string;
  alternatePhone: string | null;
  houseFlatNumber: string | null;
  buildingName: string | null;
  street: string | null;
  locality: string | null;
  landmark: string | null;
  addressInstructions: string | null;
  line1: string;
  line2: string | null;
  city: string;
  district: string | null;
  state: string;
  country: string;
  pincode: string;
  latitude: Prisma.Decimal | null;
  longitude: Prisma.Decimal | null;
  addressType: "HOME" | "WORK" | "OTHER";
  customAddressLabel: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...addr,
    mobileNumber: addr.phone,
    alternateMobileNumber: addr.alternatePhone,
    latitude: addr.latitude ? Number(addr.latitude) : null,
    longitude: addr.longitude ? Number(addr.longitude) : null,
  };
}

/**
 * Resolve the Customer record owned by an authenticated User.
 * Links unlinked guest Customer records matched by phone/email or creates one if needed.
 */
export async function resolveOrCreateCustomerForUser(
  userId: string,
  fallbackPhone?: string
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true, isActive: true },
  });
  if (!user || !user.isActive) {
    throw new AuthenticationError("Authentication required.");
  }

  let customer = await prisma.customer.findUnique({
    where: { userId: user.id },
  });
  if (customer) return customer;

  const cleanPhone =
    (user.phone ? normalizeMobileNumber(user.phone) : "") ||
    (fallbackPhone ? normalizeMobileNumber(fallbackPhone) : "");
  const normalizedEmail = user.email.toLowerCase().trim();

  customer = await prisma.customer.findFirst({
    where: {
      OR: [
        ...(cleanPhone ? [{ phone: cleanPhone }] : []),
        ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
      ],
    },
  });

  if (customer) {
    if (!customer.userId) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          userId: user.id,
          email: customer.email || normalizedEmail,
        },
      });
    }
    return customer;
  }

  if (!cleanPhone) {
    throw new ValidationError("Please add a valid mobile number to your profile first.");
  }

  return prisma.customer.create({
    data: {
      userId: user.id,
      fullName: user.name,
      phone: cleanPhone,
      email: normalizedEmail,
      transactionalOptIn: true,
    },
  });
}

export function formatPhonePlaceholderEmail(mobileNumber: string): string {
  return `${mobileNumber}@phone.toyque.local`;
}

export function isPhonePlaceholderEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.toLowerCase().endsWith("@phone.toyque.local"));
}

/**
 * Register a new customer account with strict mobile uniqueness (and optional email).
 */
export async function registerCustomerAccount(input: CustomerRegisterInput) {
  const parsed = customerRegisterSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid registration details."
    );
  }

  const { fullName, mobileNumber, email, password, gender, dateOfBirth } = parsed.data;
  const hasRealEmail = Boolean(email);
  let normalizedCustomerEmail: string | null = null;
  let userEmail = formatPhonePlaceholderEmail(mobileNumber);

  if (hasRealEmail && email) {
    const emailCheck = await validateEmailWithMx(email);
    if (!emailCheck.valid) {
      throw new ValidationError(
        emailCheck.error || "Please provide a valid email address."
      );
    }
    normalizedCustomerEmail = emailCheck.normalizedEmail;
    userEmail = emailCheck.normalizedEmail;
  }

  const [existingUserByEmail, existingUserByPhone, existingCustomerByEmail, existingCustomerByPhone] =
    await Promise.all([
      prisma.user.findUnique({ where: { email: userEmail }, select: { id: true } }),
      prisma.user.findFirst({ where: { phone: mobileNumber }, select: { id: true } }),
      normalizedCustomerEmail
        ? prisma.customer.findUnique({
            where: { email: normalizedCustomerEmail },
            select: { id: true, userId: true, phone: true, email: true },
          })
        : Promise.resolve(null),
      prisma.customer.findUnique({
        where: { phone: mobileNumber },
        select: { id: true, userId: true, email: true },
      }),
    ]);

  if (existingUserByEmail || (existingCustomerByEmail && existingCustomerByEmail.userId)) {
    throw new ConflictError("An account with this email address already exists. Please sign in.");
  }

  if (existingUserByPhone || (existingCustomerByPhone && existingCustomerByPhone.userId)) {
    throw new ConflictError("An account with this mobile number already exists. Please sign in.");
  }

  if (existingCustomerByEmail && existingCustomerByPhone && existingCustomerByEmail.id !== existingCustomerByPhone.id) {
    throw new ConflictError("Email and mobile number belong to different existing customer records.");
  }

  if (existingCustomerByEmail && existingCustomerByEmail.phone !== mobileNumber) {
    throw new ConflictError("This email address is already associated with another customer account.");
  }

  if (
    normalizedCustomerEmail &&
    existingCustomerByPhone &&
    existingCustomerByPhone.email &&
    existingCustomerByPhone.email !== normalizedCustomerEmail
  ) {
    throw new ConflictError("This mobile number is already associated with another email address.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: userEmail,
        name: fullName.trim(),
        phone: mobileNumber,
        hashedPassword,
        role: UserRole.CUSTOMER,
        isActive: true,
        tokenVersion: 1,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
      },
    });

    const reusableCustomer = existingCustomerByPhone || existingCustomerByEmail;
    const customer = reusableCustomer
      ? await tx.customer.update({
          where: { id: reusableCustomer.id },
          data: {
            userId: user.id,
            fullName: fullName.trim(),
            email: normalizedCustomerEmail ?? reusableCustomer.email ?? null,
            gender: gender ?? undefined,
            dateOfBirth: dateOfBirth instanceof Date ? dateOfBirth : undefined,
            isActive: true,
          },
        })
      : await tx.customer.create({
          data: {
            userId: user.id,
            fullName: fullName.trim(),
            phone: mobileNumber,
            email: normalizedCustomerEmail,
            gender: gender ?? null,
            dateOfBirth: dateOfBirth instanceof Date ? dateOfBirth : null,
            isActive: true,
            transactionalOptIn: true,
            marketingOptIn: false,
          },
        });

    return { user, customer };
  });

  return {
    id: result.user.id,
    customerId: result.customer.id,
    fullName: result.customer.fullName,
    email: result.customer.email,
    mobileNumber: result.customer.phone,
    gender: result.customer.gender,
    dateOfBirth: result.customer.dateOfBirth,
  };
}

/**
 * Fetch authenticated customer's profile.
 */
export async function getCustomerProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AuthenticationError("Authentication required.");
  }

  let customer = await prisma.customer.findUnique({
    where: { userId: user.id },
  });

  if (!customer && (user.phone || user.email)) {
    const cleanPhone = user.phone ? normalizeMobileNumber(user.phone) : "";
    customer = await prisma.customer.findFirst({
      where: {
        OR: [
          ...(cleanPhone ? [{ phone: cleanPhone }] : []),
          ...(user.email ? [{ email: user.email.toLowerCase() }] : []),
        ],
      },
    });
  }

  const rawEmail = customer?.email ?? user.email;
  return {
    id: customer?.id ?? user.id,
    userId: user.id,
    fullName: customer?.fullName ?? user.name,
    mobileNumber: customer?.phone ?? user.phone ?? "",
    email: isPhonePlaceholderEmail(rawEmail) ? "" : rawEmail,
    gender: customer?.gender ?? null,
    dateOfBirth: customer?.dateOfBirth ?? null,
    isActive: customer?.isActive ?? user.isActive,
    emailVerifiedAt: customer?.emailVerifiedAt ?? null,
    mobileVerifiedAt: customer?.mobileVerifiedAt ?? null,
    createdAt: customer?.createdAt ?? user.createdAt,
  };
}

/**
 * Update authenticated customer's personal profile.
 * Preserves all saved addresses and child profiles.
 */
export async function updateCustomerProfile(
  userId: string,
  input: CustomerProfileUpdateInput
) {
  const parsed = customerProfileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid profile details."
    );
  }

  const { fullName, mobileNumber, email, gender, dateOfBirth } = parsed.data;
  let normalizedCustomerEmail: string | null = null;
  let userEmail = formatPhonePlaceholderEmail(mobileNumber);

  if (email) {
    const emailCheck = await validateEmailWithMx(email);
    if (!emailCheck.valid) {
      throw new ValidationError(
        emailCheck.error || "Please provide a valid email address."
      );
    }
    normalizedCustomerEmail = emailCheck.normalizedEmail;
    userEmail = emailCheck.normalizedEmail;
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, phone: true },
  });
  if (!currentUser) {
    throw new AuthenticationError("Account not found.");
  }

  const customer = await resolveOrCreateCustomerForUser(userId, mobileNumber);

  const [dupUserEmail, dupUserPhone, dupCustEmail, dupCustPhone] = await Promise.all([
    prisma.user.findFirst({
      where: { email: userEmail, id: { not: userId } },
      select: { id: true },
    }),
    prisma.user.findFirst({
      where: { phone: mobileNumber, id: { not: userId } },
      select: { id: true },
    }),
    normalizedCustomerEmail
      ? prisma.customer.findFirst({
          where: { email: normalizedCustomerEmail, id: { not: customer.id } },
          select: { id: true },
        })
      : Promise.resolve(null),
    prisma.customer.findFirst({
      where: { phone: mobileNumber, id: { not: customer.id } },
      select: { id: true },
    }),
  ]);

  if (dupUserEmail || dupCustEmail) {
    throw new ConflictError("Another account is already using this email address.");
  }
  if (dupUserPhone || dupCustPhone) {
    throw new ConflictError("Another account is already using this mobile number.");
  }

  const emailChanged = userEmail !== currentUser.email.toLowerCase();

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        name: fullName.trim(),
        email: userEmail,
        phone: mobileNumber,
        ...(emailChanged ? { tokenVersion: { increment: 1 } } : {}),
      },
    });

    return tx.customer.update({
      where: { id: customer.id },
      data: {
        fullName: fullName.trim(),
        email: normalizedCustomerEmail,
        phone: mobileNumber,
        gender: gender ?? null,
        dateOfBirth: dateOfBirth instanceof Date ? dateOfBirth : null,
      },
    });
  });

  await logAudit({
    userId,
    action: "update",
    entityType: "customer_profile",
    entityId: customer.id,
    newValue: { fullName: updated.fullName, emailChanged },
  });

  return {
    id: updated.id,
    userId,
    fullName: updated.fullName,
    mobileNumber: updated.phone,
    email: updated.email ?? "",
    gender: updated.gender,
    dateOfBirth: updated.dateOfBirth,
    emailChanged,
  };
}

function serializeChildProfile(child: {
  id: string;
  customerId: string;
  childName: string | null;
  gender: "BOY" | "GIRL" | "PREFER_NOT_TO_SAY" | null;
  dateOfBirth: Date;
  parentalConsentGiven: boolean;
  createdAt: Date;
  updatedAt: Date;
  interests?: Array<{
    categoryId: string;
    category: { id: string; name: string; slug: string };
  }>;
}) {
  const ageSegment = getChildAgeSegment(child.dateOfBirth);
  return {
    id: child.id,
    customerId: child.customerId,
    childName: child.childName,
    gender: child.gender,
    dateOfBirth: child.dateOfBirth,
    parentalConsentGiven: child.parentalConsentGiven,
    createdAt: child.createdAt,
    updatedAt: child.updatedAt,
    age: calculateChildAge(child.dateOfBirth),
    ageSegment: {
      key: ageSegment.key,
      label: ageSegment.label,
      rangeLabel: ageSegment.rangeLabel,
    },
    birthdayMonth: getBirthdayMonth(child.dateOfBirth),
    interests: (child.interests ?? []).map((item) => ({
      id: item.category.id,
      name: item.category.name,
      slug: item.category.slug,
    })),
    interestCategoryIds: (child.interests ?? []).map((item) => item.categoryId),
  };
}

/**
 * Resolve valid active ProductCategory IDs for child toy interests.
 */
async function resolveValidInterestCategoryIds(rawIds: string[] = []): Promise<string[]> {
  const uniqueIds = Array.from(new Set(rawIds.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) return [];
  const validCategories = await prisma.productCategory.findMany({
    where: { id: { in: uniqueIds }, isActive: true },
    select: { id: true },
  });
  return validCategories.map((c) => c.id);
}

/**
 * List child profiles for the authenticated customer with dynamically computed ages,
 * age segments, and selected toy interest categories.
 */
export async function listCustomerChildren(userId: string) {
  const customer = await resolveOrCreateCustomerForUser(userId);
  const children = await prisma.customerChild.findMany({
    where: { customerId: customer.id },
    include: {
      interests: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ dateOfBirth: "desc" }, { createdAt: "desc" }],
  });

  return children.map(serializeChildProfile);
}

export async function createCustomerChild(userId: string, input: CustomerChildInput) {
  const parsed = customerChildSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid child profile data."
    );
  }

  if (!parsed.data.parentalConsentGiven) {
    throw new ValidationError(
      "Verifiable parental consent is required before saving a child profile."
    );
  }

  const customer = await resolveOrCreateCustomerForUser(userId);
  const validCategoryIds = await resolveValidInterestCategoryIds(
    parsed.data.interestCategoryIds
  );

  const created = await prisma.customerChild.create({
    data: {
      customerId: customer.id,
      childName: parsed.data.childName,
      gender: parsed.data.gender ?? null,
      dateOfBirth: parsed.data.dateOfBirth,
      parentalConsentGiven: true,
      ...(validCategoryIds.length > 0
        ? {
            interests: {
              create: validCategoryIds.map((categoryId) => ({ categoryId })),
            },
          }
        : {}),
    },
    include: {
      interests: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  });

  return serializeChildProfile(created);
}

export async function updateCustomerChild(
  userId: string,
  childId: string,
  input: CustomerChildInput
) {
  const parsed = customerChildSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid child profile data."
    );
  }

  const customer = await resolveOrCreateCustomerForUser(userId);
  const existing = await prisma.customerChild.findFirst({
    where: { id: childId, customerId: customer.id },
  });

  if (!existing) {
    throw new NotFoundError("Child profile not found.");
  }

  const validCategoryIds = await resolveValidInterestCategoryIds(
    parsed.data.interestCategoryIds
  );

  const updated = await prisma.$transaction(async (tx) => {
    await tx.customerChildInterest.deleteMany({
      where: { childId: existing.id },
    });

    return tx.customerChild.update({
      where: { id: existing.id },
      data: {
        childName: parsed.data.childName,
        gender: parsed.data.gender ?? null,
        dateOfBirth: parsed.data.dateOfBirth,
        ...(validCategoryIds.length > 0
          ? {
              interests: {
                create: validCategoryIds.map((categoryId) => ({ categoryId })),
              },
            }
          : {}),
      },
      include: {
        interests: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });
  });

  return serializeChildProfile(updated);
}

export async function deleteCustomerChild(userId: string, childId: string) {
  const customer = await resolveOrCreateCustomerForUser(userId);
  const existing = await prisma.customerChild.findFirst({
    where: { id: childId, customerId: customer.id },
  });

  if (!existing) {
    throw new NotFoundError("Child profile not found.");
  }

  await prisma.customerChild.delete({ where: { id: existing.id } });
  return { deleted: true };
}

/**
 * List saved addresses for the authenticated customer.
 */
export async function listCustomerAddresses(userId: string) {
  const customer = await resolveOrCreateCustomerForUser(userId);
  const addresses = await prisma.customerAddress.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return addresses.map(formatSerializedAddress);
}

export async function createCustomerAddress(
  userId: string,
  input: StructuredAddressInput
) {
  const parsed = structuredAddressSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid delivery address data."
    );
  }

  const data = parsed.data;
  const customer = await resolveOrCreateCustomerForUser(userId);
  const existingCount = await prisma.customerAddress.count({
    where: { customerId: customer.id },
  });

  const shouldBeDefault = Boolean(data.isDefault) || existingCount === 0;
  const { line1, line2 } = composeAddressLines(data);

  const created = await prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId: customer.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.create({
      data: {
        customerId: customer.id,
        recipientName: data.recipientName,
        phone: data.mobileNumber,
        alternatePhone: data.alternateMobileNumber ?? null,
        houseFlatNumber: data.houseFlatNumber,
        buildingName: data.buildingName ?? null,
        street: data.street,
        locality: data.locality,
        landmark: data.landmark ?? null,
        addressInstructions: data.addressInstructions ?? null,
        line1,
        line2,
        pincode: data.pincode,
        city: data.city,
        district: data.district,
        state: data.state,
        country: data.country || "India",
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        addressType: data.addressType,
        customAddressLabel:
          data.addressType === "OTHER" ? data.customAddressLabel ?? null : null,
        isDefault: shouldBeDefault,
      },
    });
  });

  return formatSerializedAddress(created);
}

export async function updateCustomerAddress(
  userId: string,
  addressId: string,
  input: StructuredAddressInput
) {
  const parsed = structuredAddressSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message || "Invalid delivery address data."
    );
  }

  const customer = await resolveOrCreateCustomerForUser(userId);
  const existing = await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });

  if (!existing) {
    throw new NotFoundError("Delivery address not found.");
  }

  const data = parsed.data;
  const { line1, line2 } = composeAddressLines(data);
  const nextIsDefault = data.isDefault ?? existing.isDefault;

  const updated = await prisma.$transaction(async (tx) => {
    if (nextIsDefault) {
      await tx.customerAddress.updateMany({
        where: { customerId: customer.id, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return tx.customerAddress.update({
      where: { id: addressId },
      data: {
        recipientName: data.recipientName,
        phone: data.mobileNumber,
        alternatePhone: data.alternateMobileNumber ?? null,
        houseFlatNumber: data.houseFlatNumber,
        buildingName: data.buildingName ?? null,
        street: data.street,
        locality: data.locality,
        landmark: data.landmark ?? null,
        addressInstructions: data.addressInstructions ?? null,
        line1,
        line2,
        pincode: data.pincode,
        city: data.city,
        district: data.district,
        state: data.state,
        country: data.country || "India",
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        addressType: data.addressType,
        customAddressLabel:
          data.addressType === "OTHER" ? data.customAddressLabel ?? null : null,
        isDefault: nextIsDefault,
      },
    });
  });

  return formatSerializedAddress(updated);
}

export async function deleteCustomerAddress(userId: string, addressId: string) {
  const customer = await resolveOrCreateCustomerForUser(userId);
  const existing = await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });

  if (!existing) {
    throw new NotFoundError("Delivery address not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.customerAddress.delete({ where: { id: addressId } });

    if (existing.isDefault) {
      const nextDefault = await tx.customerAddress.findFirst({
        where: { customerId: customer.id },
        orderBy: { createdAt: "desc" },
      });
      if (nextDefault) {
        await tx.customerAddress.update({
          where: { id: nextDefault.id },
          data: { isDefault: true },
        });
      }
    }
  });

  return { deleted: true };
}

export async function setDefaultCustomerAddress(userId: string, addressId: string) {
  const customer = await resolveOrCreateCustomerForUser(userId);
  const existing = await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId: customer.id },
  });

  if (!existing) {
    throw new NotFoundError("Delivery address not found.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.customerAddress.updateMany({
      where: { customerId: customer.id, isDefault: true },
      data: { isDefault: false },
    });

    return tx.customerAddress.update({
      where: { id: addressId },
      data: { isDefault: true },
    });
  });

  return formatSerializedAddress(updated);
}
