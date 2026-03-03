import { PrismaClient } from "@prisma/client";

// Optimize Prisma Client for serverless environments
// Singleton pattern to reuse connection across invocations
let prismaClient: PrismaClient | null = null;

function getPrismaClient(): PrismaClient {
  if (!prismaClient) {
    prismaClient = new PrismaClient({
      // Disable logging in production for better performance
      log: process.env.NODE_ENV !== 'production'
        // ? ['query', 'error', 'warn']
        ? ['error', 'warn']
        : ['error'],
      // Add error handling to prevent connection pool exhaustion
      errorFormat: 'pretty',
    });
  }
  return prismaClient;
}

export const prisma = getPrismaClient();
export default prisma;
