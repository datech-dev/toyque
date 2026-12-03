import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { getPasswordStrengthError } from "../src/lib/password";

async function main() {
  const [, , rawEmail, newPassword] = process.argv;
  if (!rawEmail || !newPassword) {
    console.error('Usage: npx tsx --env-file=.env scripts/reset-password.ts <email> "<NewStrongPassword>"');
    process.exit(1);
  }

  const strengthErr = getPasswordStrengthError(newPassword);
  if (strengthErr) {
    console.error(`Weak password rejected: ${strengthErr}`);
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const email = rawEmail.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      console.error(`No user found for email: ${email}`);
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        hashedPassword,
        tokenVersion: { increment: 1 },
      },
    });

    console.log(`Password updated and active sessions revoked for ${user.email} (${user.role}).`);
  } finally {
    await prisma.$disconnect();
  }
}

main();

