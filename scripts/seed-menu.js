const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Clear existing menu items
  await prisma.menuItem.deleteMany();

  // Top-level items
  const home = await prisma.menuItem.create({ data: { label: 'Home', url: '/', position: 0, menu: 'main' } });

  const about = await prisma.menuItem.create({ data: { label: 'About Us', url: '/about-us', position: 1, menu: 'main' } });
  await prisma.menuItem.createMany({ data: [
    { label: 'Company Overview', url: '/about-us#company-overview', parentId: about.id, position: 0, menu: 'main' },
    { label: 'Vision Mission Value', url: '/about-us#vision-mission-value', parentId: about.id, position: 1, menu: 'main' },
    { label: 'Why Choose Us', url: '/about-us#why-choose-us', parentId: about.id, position: 2, menu: 'main' },
    { label: 'Certificates and Awards', url: '/about-us#certificates-and-awards', parentId: about.id, position: 3, menu: 'main' },
    { label: 'Partner with Us', url: '/partner-with-us', parentId: about.id, position: 4, menu: 'main' },
    { label: 'FAQ', url: '/about-us#faq', parentId: about.id, position: 5, menu: 'main' },
    { label: 'PTR PTS Calculator', url: '/ptr-pts-calculator', parentId: about.id, position: 6, menu: 'main' },
  ]});

  const services = await prisma.menuItem.create({ data: { label: 'Services', url: '/pcd-franchise-services', position: 2, menu: 'main' } });
  await prisma.menuItem.createMany({ data: [
    { label: 'Ethical Promotion', url: '/ethical-promotion', parentId: services.id, position: 0, menu: 'main' },
    { label: 'Third Party Manufacturing', url: '/third-party-manufacturing', parentId: services.id, position: 1, menu: 'main' },
    { label: 'PCD Franchise Services', url: '/pcd-franchise-services', parentId: services.id, position: 2, menu: 'main' },
  ]});

  const products = await prisma.menuItem.create({ data: { label: 'Our Products', url: '/tablets', position: 3, menu: 'main' } });

  // By Dosage Form
  const dosageForm = await prisma.menuItem.create({ data: { label: 'By Dosage Form', url: '#', parentId: products.id, position: 0, menu: 'main' } });
  await prisma.menuItem.createMany({ data: [
    { label: 'Tablets', url: '/tablets', parentId: dosageForm.id, position: 0, menu: 'main' },
    { label: 'Capsules', url: '/capsules-softgel-capsules', parentId: dosageForm.id, position: 1, menu: 'main' },
    { label: 'Softgel', url: '/capsules-softgel-capsules', parentId: dosageForm.id, position: 2, menu: 'main' },
    { label: 'Syrups / Suspension / Drops / Nano Shots', url: '/syrups-suspension', parentId: dosageForm.id, position: 3, menu: 'main' },
    { label: 'Dry Syrups', url: '/dry-syrups', parentId: dosageForm.id, position: 4, menu: 'main' },
    { label: 'Injections Infusion', url: '/injections-infusion', parentId: dosageForm.id, position: 5, menu: 'main' },
    { label: 'Ointments / Cream / Gel / Oil / Lotion / Soaps / Sprays', url: '/ointments-cream-gel-oil', parentId: dosageForm.id, position: 6, menu: 'main' },
    { label: 'Eye/Ear/Nasal Drops', url: '/eyeearnasal-drops', parentId: dosageForm.id, position: 7, menu: 'main' },
    { label: 'Eye Ointments', url: '/eyeearnasal-drops', parentId: dosageForm.id, position: 8, menu: 'main' },
    { label: 'Sachets Powder Jar', url: '/sachets-powder-jar', parentId: dosageForm.id, position: 9, menu: 'main' },
    { label: 'Dental Care', url: '/dental-care', parentId: dosageForm.id, position: 10, menu: 'main' },
    { label: 'Respules / Inhalers', url: '/respules', parentId: dosageForm.id, position: 11, menu: 'main' },
    { label: 'New Launch Products', url: '/new-launch-products', parentId: dosageForm.id, position: 12, menu: 'main' },
  ]});

  // By Therapy Wise
  const therapyWise = await prisma.menuItem.create({ data: { label: 'By Therapy Wise', url: '#', parentId: products.id, position: 1, menu: 'main' } });
  await prisma.menuItem.createMany({ data: [
    { label: 'Ayurvedic And Herbal Medicine', url: '/ayurvedic-and-herbal-medicine', parentId: therapyWise.id, position: 0, menu: 'main' },
    { label: 'Anti Fungal', url: '/anti-fungal', parentId: therapyWise.id, position: 1, menu: 'main' },
    { label: 'Anti Asthmatic', url: '/anti-asthmatic', parentId: therapyWise.id, position: 2, menu: 'main' },
    { label: 'Anti Cough Mucolytic Cough Syurp', url: '/anti-cough-mucolytic-cough-syurp', parentId: therapyWise.id, position: 3, menu: 'main' },
    { label: 'Gastro Enterology', url: '/gastro-enterology', parentId: therapyWise.id, position: 4, menu: 'main' },
    { label: 'Nutraceutical', url: '/nutraceutical', parentId: therapyWise.id, position: 5, menu: 'main' },
    { label: 'Orthopedic', url: '/orthopedic', parentId: therapyWise.id, position: 6, menu: 'main' },
    { label: 'Pain Killer', url: '/pain-killer', parentId: therapyWise.id, position: 7, menu: 'main' },
    { label: 'General', url: '/general', parentId: therapyWise.id, position: 8, menu: 'main' },
    { label: 'Anti Allergic', url: '/anti-allergic', parentId: therapyWise.id, position: 9, menu: 'main' },
    { label: 'Anti Biotic', url: '/anti-biotic', parentId: therapyWise.id, position: 10, menu: 'main' },
    { label: 'Anti Malarial', url: '/anti-malarial', parentId: therapyWise.id, position: 11, menu: 'main' },
    { label: 'Corticosteroids Drugs', url: '/corticosteroids-drugs', parentId: therapyWise.id, position: 12, menu: 'main' },
    { label: 'Gynaecology', url: '/gynaecology', parentId: therapyWise.id, position: 13, menu: 'main' },
    { label: 'Neurology', url: '/neurology', parentId: therapyWise.id, position: 14, menu: 'main' },
    { label: 'Surgical', url: '/surgical', parentId: therapyWise.id, position: 15, menu: 'main' },
    { label: 'Urology', url: '/urology', parentId: therapyWise.id, position: 16, menu: 'main' },
    { label: 'Multivitamins', url: '/multivitamins', parentId: therapyWise.id, position: 17, menu: 'main' },
  ]});

  // Our Division
  const division = await prisma.menuItem.create({ data: { label: 'Our Division', url: '/#our-division', position: 4, menu: 'main' } });
  await prisma.menuItem.createMany({ data: [
    { label: 'Ethics Medinova', url: 'https://www.ethicsmedinova.com/', target: '_blank', parentId: division.id, position: 0, menu: 'main' },
    { label: 'Edlark Derma Care', url: 'http://www.edlarkdermacare.com/', target: '_blank', parentId: division.id, position: 1, menu: 'main' },
    { label: 'Norchem Healthcare', url: 'https://norchemhealthcare.com/', target: '_blank', parentId: division.id, position: 2, menu: 'main' },
    { label: 'Rednirus Cardio Care', url: 'http://redniruscardio.com/', target: '_blank', parentId: division.id, position: 3, menu: 'main' },
  ]});

  await prisma.menuItem.createMany({ data: [
    { label: 'Visual Aid', url: '/visual-aids', position: 5, menu: 'main' },
    { label: 'Blogs', url: '/blog', position: 6, menu: 'main' },
    { label: 'Career', url: '/career', position: 7, menu: 'main' },
    { label: 'Contact Us', url: '/contact-us', position: 8, menu: 'main' },
  ]});

  // Seed visual aid with the current Heyzine flipbook
  await prisma.visualAid.create({
    data: {
      title: 'Ethics Medinova Visual Aid Catalog',
      slug: 'ethics-medinova-visual-aid-catalog',
      description: 'Complete product visual aid catalog for Ethics Medinova pharmaceutical products.',
      flipbookUrl: 'https://heyzine.com/flip-book/af154e74b5.html',
      sortOrder: 0,
      isActive: true,
    }
  });

  console.log('Menu and Visual Aids seeded successfully!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
