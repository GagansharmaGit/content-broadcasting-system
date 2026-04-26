import "dotenv/config";
import { db } from "../config/db";
import { users } from "./schema/users";
import { hashPassword } from "../utils/hash.util";
import { eq } from "drizzle-orm";

// Seeds one principal and three teachers with known credentials
async function seed() {
  const accounts = [
    { name: "Principal Admin", email: "principal@school.com", password: "Principal@123", role: "principal" as const },
    { name: "Teacher Alice", email: "alice@school.com", password: "Teacher@123", role: "teacher" as const },
    { name: "Teacher Bob", email: "bob@school.com", password: "Teacher@123", role: "teacher" as const },
    { name: "Teacher Carol", email: "carol@school.com", password: "Teacher@123", role: "teacher" as const },
  ];

  for (const account of accounts) {
    const existing = await db.query.users.findFirst({
      where: eq(users.email, account.email),
    });

    if (existing) {
      console.log(`Skipping ${account.email} — already exists`);
      continue;
    }

    const passwordHash = await hashPassword(account.password);
    const [user] = await db
      .insert(users)
      .values({ ...account, passwordHash })
      .returning({ id: users.id, email: users.email, role: users.role });

    console.log(`Created ${user.role}: ${user.email} (id: ${user.id})`);
  }

  console.log("Seed complete");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
