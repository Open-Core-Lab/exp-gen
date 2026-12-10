import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const connectDB = async () => {
  await prisma.$connect();
  console.log("✅ Prisma connected to MongoDB");
};

export const disconnectDB = async () => {
  await prisma.$disconnect();
};

export default prisma;
