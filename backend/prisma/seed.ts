import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function upsertUser(name: string, email: string, role: Role) {
  const passwordHash = await bcrypt.hash("Password123!", 10);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash, role },
  });
}

async function main() {
  await upsertUser("Admin User", "admin@erp.test", Role.ADMIN);
  await upsertUser("Sales User", "sales@erp.test", Role.SALES);
  await upsertUser("Warehouse User", "warehouse@erp.test", Role.WAREHOUSE);
  await upsertUser("Accounts User", "accounts@erp.test", Role.ACCOUNTS);
  console.log("Seeded test users for all 4 roles. Password for all: Password123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
