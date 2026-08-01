const { Client } = require('pg');

const connectionString = "postgresql://neondb_owner:npg_Amds0Kxgk7Hy@ep-curly-wave-az8qy77a-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

const ddl = `
-- Drop existing tables if needed or create
CREATE TABLE IF NOT EXISTS public."Role" (
    id SERIAL PRIMARY KEY,
    name text UNIQUE NOT NULL,
    description text DEFAULT '' NOT NULL,
    permissions text DEFAULT '[]' NOT NULL,
    "isDefault" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."User" (
    id SERIAL PRIMARY KEY,
    email text UNIQUE NOT NULL,
    name text NOT NULL,
    password text NOT NULL,
    role text DEFAULT 'admin' NOT NULL,
    "roleId" integer REFERENCES public."Role"(id),
    "isActive" boolean DEFAULT true NOT NULL,
    "lastLogin" timestamp(3),
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3)
);

CREATE TABLE IF NOT EXISTS public."Category" (
    id SERIAL PRIMARY KEY,
    name text NOT NULL,
    slug text UNIQUE NOT NULL,
    type text DEFAULT 'dosage_form' NOT NULL,
    "pageSlug" text DEFAULT '' NOT NULL,
    icon text DEFAULT '' NOT NULL,
    "parentId" integer REFERENCES public."Category"(id),
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."Product" (
    id SERIAL PRIMARY KEY,
    name text NOT NULL,
    slug text UNIQUE NOT NULL,
    composition text DEFAULT '' NOT NULL,
    packing text DEFAULT '' NOT NULL,
    image text DEFAULT '' NOT NULL,
    "galleryImages" text DEFAULT '[]' NOT NULL,
    description text DEFAULT '' NOT NULL,
    "categoryId" integer REFERENCES public."Category"(id),
    "dosageFormId" integer REFERENCES public."Category"(id),
    "therapyWiseId" integer REFERENCES public."Category"(id),
    "isActive" boolean DEFAULT true NOT NULL,
    price text DEFAULT '' NOT NULL,
    "htmlContent" text DEFAULT '' NOT NULL,
    "sortOrder" integer DEFAULT 0 NOT NULL,
    tags text DEFAULT '[]' NOT NULL,
    "metaTitle" text DEFAULT '' NOT NULL,
    "metaDesc" text DEFAULT '' NOT NULL,
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."Page" (
    id SERIAL PRIMARY KEY,
    title text NOT NULL,
    slug text UNIQUE NOT NULL,
    type text DEFAULT 'page' NOT NULL,
    content text DEFAULT '' NOT NULL,
    tags text DEFAULT '[]' NOT NULL,
    "metaTitle" text DEFAULT '' NOT NULL,
    "metaDesc" text DEFAULT '' NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."BlogPost" (
    id SERIAL PRIMARY KEY,
    title text NOT NULL,
    slug text UNIQUE NOT NULL,
    excerpt text DEFAULT '' NOT NULL,
    content text DEFAULT '' NOT NULL,
    image text DEFAULT '' NOT NULL,
    author text DEFAULT 'Admin' NOT NULL,
    tags text DEFAULT '[]' NOT NULL,
    category text DEFAULT 'general' NOT NULL,
    "isPublished" boolean DEFAULT false NOT NULL,
    "metaTitle" text DEFAULT '' NOT NULL,
    "metaDesc" text DEFAULT '' NOT NULL,
    views integer DEFAULT 0 NOT NULL,
    "sortOrder" integer DEFAULT 0 NOT NULL,
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."Enquiry" (
    id SERIAL PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL,
    phone text NOT NULL,
    city text DEFAULT '' NOT NULL,
    message text DEFAULT '' NOT NULL,
    organization text DEFAULT '' NOT NULL,
    "requestType" text DEFAULT '' NOT NULL,
    source text DEFAULT 'website' NOT NULL,
    "cvUrl" text DEFAULT '' NOT NULL,
    read boolean DEFAULT false NOT NULL,
    status text DEFAULT 'new' NOT NULL,
    "createdAt" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS public."Setting" (
    id SERIAL PRIMARY KEY,
    key text UNIQUE NOT NULL,
    value text DEFAULT '' NOT NULL
);

CREATE TABLE IF NOT EXISTS public."SiteSetting" (
    id SERIAL PRIMARY KEY,
    key text UNIQUE NOT NULL,
    value text DEFAULT '' NOT NULL
);
`;

async function run() {
  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    console.log("Creating tables on Neon PostgreSQL...");
    await client.query(ddl);
    console.log("Schema tables created successfully!");

    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log("Tables present in Neon database:", tables.rows.map(r => r.table_name));

    await client.end();
  } catch (err) {
    console.error("Error creating tables:", err);
  }
}

run();
