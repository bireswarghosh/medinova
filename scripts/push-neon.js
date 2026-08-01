const { execSync } = require('child_process');

process.env.DATABASE_URL = "postgresql://neondb_owner:npg_Amds0Kxgk7Hy@ep-curly-wave-az8qy77a-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

try {
  console.log("Pushing Prisma schema to Neon PostgreSQL...");
  const out = execSync("npx prisma db push --accept-data-loss", { encoding: "utf-8" });
  console.log(out);
} catch (err) {
  console.error("Prisma db push error:", err.stdout || err.message);
}
