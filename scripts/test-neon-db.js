const { Client } = require('pg');

const connectionString = process.env.DATABASE_URL || "postgresql://neondb_owner:npg_Amds0Kxgk7Hy@ep-curly-wave-az8qy77a-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

async function test() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  });
  try {
    await client.connect();
    console.log("Connected successfully to Neon PostgreSQL!");
    const res = await client.query('SELECT NOW(), current_database(), current_user');
    console.log("QueryResult:", res.rows[0]);
    await client.end();
  } catch (err) {
    console.error("Connection error:", err);
  }
}

test();
