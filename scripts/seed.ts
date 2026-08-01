import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const password = await bcrypt.hash('admin123', 12)
  const user = await prisma.user.upsert({
    where: { email: 'admin@medinova.com' },
    update: {},
    create: { email: 'admin@medinova.com', name: 'Admin', password, role: 'admin' },
  })
  console.log('Admin user created:', user.email)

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
  ]

  for (const cat of cats) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    })
  }
  console.log(`Seed ${cats.length} categories`)
}

main().catch(console.error).finally(() => prisma.$disconnect())
