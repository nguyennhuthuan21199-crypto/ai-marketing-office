import { PrismaClient } from "@prisma/client";

export function resolveRuntimeDatabaseUrl(): string | undefined {
  let url =
    process.env.DATABASE_URL_POOLED?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL?.trim();

  if (!url) return undefined;

  // Tự động gắn pgbouncer=true cho Supabase Transaction Pooler (:6543) trên Serverless để tránh lỗi prepared statement
  if (
    (url.startsWith("postgres://") || url.startsWith("postgresql://")) &&
    url.includes(":6543") &&
    !url.includes("pgbouncer=true")
  ) {
    url += (url.includes("?") ? "&" : "?") + "pgbouncer=true";
  }

  return url;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const resolvedUrl = resolveRuntimeDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient(
    resolvedUrl
      ? {
          datasources: {
            db: { url: resolvedUrl },
          },
        }
      : undefined
  );

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
