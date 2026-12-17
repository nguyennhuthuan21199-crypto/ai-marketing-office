import { execSync } from "node:child_process";

function run(cmd, extraEnv = {}) {
  console.log(`\n[vercel-build] > ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
}

function toDirectDdlUrl(url) {
  let clean = url.trim();
  // Supabase Pooler port 6543 (Transaction mode) -> chuyển sang 5432 (Session mode) để chạy DDL tạo bảng an toàn qua IPv4
  if (clean.includes("pooler.supabase.com:6543")) {
    clean = clean.replace("pooler.supabase.com:6543", "pooler.supabase.com:5432");
  }
  clean = clean
    .replace(/([?&])pgbouncer=true(&?)/gi, (_, p1, p2) => (p2 ? p1 : ""))
    .replace(/[?&]$/, "");
  return clean;
}

const rawDbUrl = (
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  ""
).trim();

const isPostgres =
  rawDbUrl.startsWith("postgres://") ||
  rawDbUrl.startsWith("postgresql://") ||
  Boolean(process.env.VERCEL);

if (isPostgres) {
  console.log("[vercel-build] Chế độ Cloud PostgreSQL (Vercel / Supabase / Neon)");
  run("npx prisma generate --schema=prisma/schema.postgres.prisma", {
    DATABASE_URL:
      rawDbUrl || "postgresql://postgres:postgres@localhost:5432/postgres",
  });

  if (rawDbUrl.startsWith("postgres://") || rawDbUrl.startsWith("postgresql://")) {
    const ddlUrl = (
      process.env.DIRECT_URL ||
      process.env.POSTGRES_URL_NON_POOLING ||
      toDirectDdlUrl(rawDbUrl)
    ).trim();

    console.log("[vercel-build] Đang đồng bộ bảng PostgreSQL tự động...");
    run(
      "npx prisma db push --schema=prisma/schema.postgres.prisma --skip-generate",
      { DATABASE_URL: ddlUrl }
    );
  } else {
    console.warn(
      "[vercel-build] Chưa có DATABASE_URL lúc build — bỏ qua db push (hãy thêm DATABASE_URL trong Vercel Settings rồi Redeploy)."
    );
  }
} else {
  console.log("[vercel-build] Chế độ Local SQLite");
  run("npx prisma generate --schema=prisma/schema.prisma");
}

run("npx next build");
