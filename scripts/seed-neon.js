const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const connectionString = "postgresql://neondb_owner:npg_Amds0Kxgk7Hy@ep-curly-wave-az8qy77a-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require";

async function seed() {
  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    console.log("Seeding Neon PostgreSQL...");

    const hashedPassword = await bcrypt.hash('admin123', 12);
    
    // Seed Admin User
    await client.query(`
      INSERT INTO public."User" (email, name, password, role, "isActive", "createdAt", "updatedAt")
      VALUES ('admin@medinova.com', 'Admin', $1, 'admin', true, NOW(), NOW())
      ON CONFLICT (email) DO NOTHING
    `, [hashedPassword]);
    console.log("Admin user seeded: admin@medinova.com / admin123");

    // Seed Categories
    const cats = [
      { name: 'Tablets', slug: 'tablets', type: 'dosage_form' },
      { name: 'Capsules Softgel Capsules', slug: 'capsules-softgel-capsules', type: 'dosage_form' },
      { name: 'Syrups Suspension', slug: 'syrups-suspension', type: 'dosage_form' },
      { name: 'Dry Syrups', slug: 'dry-syrups', type: 'dosage_form' },
      { name: 'Injections Infusion', slug: 'injections-infusion', type: 'dosage_form' },
      { name: 'Drops Nano Shots', slug: 'drops-nano-shots', type: 'dosage_form' },
      { name: 'Ointments Cream Gel Oil', slug: 'ointments-cream-gel-oil', type: 'dosage_form' },
      { name: 'Eye/Ear/Nasal Drops', slug: 'eyeearnasal-drops', type: 'dosage_form' },
      { name: 'Sachets Powder Jar', slug: 'sachets-powder-jar', type: 'dosage_form' },
      { name: 'Dental Care', slug: 'dental-care', type: 'dosage_form' },
      { name: 'Respules', slug: 'respules', type: 'dosage_form' },
      { name: 'New Launch Products', slug: 'new-launch-products', type: 'dosage_form' },
      { name: 'Tube Pack', slug: 'tube-pack', type: 'dosage_form' },
      { name: 'Ayurvedic And Herbal Medicine', slug: 'ayurvedic-and-herbal-medicine', type: 'therapy_wise' },
      { name: 'Anti Fungal', slug: 'anti-fungal', type: 'therapy_wise' },
      { name: 'Anti Asthmatic', slug: 'anti-asthmatic', type: 'therapy_wise' },
      { name: 'Anti Cough Mucolytic Cough Syurp', slug: 'anti-cough-mucolytic-cough-syurp', type: 'therapy_wise' },
      { name: 'Gastro Enterology', slug: 'gastro-enterology', type: 'therapy_wise' },
      { name: 'Nutraceutical', slug: 'nutraceutical', type: 'therapy_wise' },
      { name: 'Orthopedic', slug: 'orthopedic', type: 'therapy_wise' },
      { name: 'Pain Killer', slug: 'pain-killer', type: 'therapy_wise' },
      { name: 'General', slug: 'general', type: 'therapy_wise' },
      { name: 'Anti Allergic', slug: 'anti-allergic', type: 'therapy_wise' },
      { name: 'Anti Biotic', slug: 'anti-biotic', type: 'therapy_wise' },
      { name: 'Anti Malarial', slug: 'anti-malarial', type: 'therapy_wise' },
      { name: 'Corticosteroids Drugs', slug: 'corticosteroids-drugs', type: 'therapy_wise' },
      { name: 'Gynaecology', slug: 'gynaecology', type: 'therapy_wise' },
      { name: 'Neurology', slug: 'neurology', type: 'therapy_wise' },
      { name: 'Surgical', slug: 'surgical', type: 'therapy_wise' },
      { name: 'Urology', slug: 'urology', type: 'therapy_wise' },
      { name: 'Multivitamins', slug: 'multivitamins', type: 'therapy_wise' },
      { name: 'Migraine', slug: 'migraine', type: 'therapy_wise' },
      { name: 'Cardio Care', slug: 'cardio-care', type: 'therapy_wise' },
      { name: 'Diabetic', slug: 'diabetic', type: 'therapy_wise' },
      { name: 'Derma', slug: 'derma', type: 'therapy_wise' },
    ];

    for (const cat of cats) {
      await client.query(`
        INSERT INTO public."Category" (name, slug, type, "createdAt", "updatedAt")
        VALUES ($1, $2, $3, NOW(), NOW())
        ON CONFLICT (slug) DO NOTHING
      `, [cat.name, cat.slug, cat.type]);
    }
    console.log(`Seeded ${cats.length} categories into Neon PostgreSQL`);

    await client.end();
  } catch (err) {
    console.error("Seeding error:", err);
  }
}

seed();
