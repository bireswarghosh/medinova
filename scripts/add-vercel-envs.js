const { execSync } = require('child_process');

const envs = [
  { key: 'DATABASE_URL', val: 'postgresql://neondb_owner:npg_Amds0Kxgk7Hy@ep-curly-wave-az8qy77a-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require' },
  { key: 'JWT_SECRET', val: 'medinova-admin-secret-key-2026' },
  { key: 'NEXT_PUBLIC_SITE_URL', val: 'https://medinova-bireswarghosh.vercel.app' }
];

for (const { key, val } of envs) {
  try {
    console.log(`Setting ${key} on Vercel...`);
    execSync(`npx vercel env rm ${key} production --yes`, { stdio: 'ignore' });
  } catch {}
  try {
    execSync(`echo "${val}" | npx vercel env add ${key} production`, { stdio: 'inherit' });
    console.log(`Successfully added ${key} to Vercel production!`);
  } catch (err) {
    console.error(`Failed to add ${key}:`, err.message);
  }
}
