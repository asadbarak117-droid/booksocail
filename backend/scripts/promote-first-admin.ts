import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaClient } from "@prisma/client";

if (!stdin.isTTY || !stdout.isTTY) {
  console.error("This one-time operation requires an interactive terminal.");
  process.exit(1);
}

const prompt = createInterface({ input: stdin, output: stdout });
const prisma = new PrismaClient();

try {
  const email = (await prompt.question("Existing account email to promote: "))
    .trim()
    .toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error(
      "A valid existing account email is required. No account was changed.",
    );
    process.exitCode = 1;
  } else {
    const confirmation = await prompt.question(
      `Type PROMOTE ${email} to confirm: `,
    );
    if (confirmation !== `PROMOTE ${email}`) {
      console.error("Confirmation did not match. No account was changed.");
      process.exitCode = 1;
    } else {
      await prisma.$transaction(
        async (transaction) => {
          const adminCount = await transaction.user.count({
            where: { role: "ADMIN" },
          });
          if (adminCount !== 0)
            throw new Error(
              "An ADMIN account already exists; this first-admin operation is closed.",
            );

          const user = await transaction.user.findUnique({
            where: { email },
            select: { id: true, role: true, isDisabled: true },
          });
          if (!user)
            throw new Error("No account exists for the confirmed email.");
          if (user.role !== "USER" || user.isDisabled)
            throw new Error("The account cannot be promoted.");

          const promoted = await transaction.user.updateMany({
            where: { id: user.id, role: "USER", isDisabled: false },
            data: { role: "ADMIN" },
          });
          if (promoted.count !== 1)
            throw new Error(
              "The account changed during confirmation; no promotion was completed.",
            );

          await transaction.authSession.updateMany({
            where: { userId: user.id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        },
        { isolationLevel: "Serializable" },
      );
      console.log(
        "The confirmed existing account is now ADMIN. Its prior sessions were revoked; sign in again.",
      );
    }
  }
} catch (error) {
  process.exitCode = 1;
  if (
    error instanceof Error &&
    ["An ADMIN", "No account", "The account"].some((message) =>
      error.message.startsWith(message),
    )
  ) {
    console.error(`${error.message} No other accounts were changed.`);
  } else {
    console.error(
      "The operation failed. No account was changed. Check database connectivity and migration status without displaying credentials.",
    );
  }
} finally {
  prompt.close();
  await prisma.$disconnect();
}
