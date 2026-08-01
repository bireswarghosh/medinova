import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { DEFAULT_ROLES } from '../lib/permissions'

const prisma = new PrismaClient()

async function main() {
  for (const role of DEFAULT_ROLES) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { permissions: JSON.stringify(role.permissions), description: role.description, isDefault: role.isDefault },
      create: { name: role.name, description: role.description, permissions: JSON.stringify(role.permissions), isDefault: role.isDefault },
    })
  }
  console.log('Seeded default roles')

  const superAdminRole = await prisma.role.findUnique({ where: { name: 'Super Admin' } })
  const existingUser = await prisma.user.findUnique({ where: { email: 'admin@medinova.com' } })
  if (!existingUser) {
    const hash = await bcrypt.hash('admin123', 12)
    await prisma.user.create({
      data: {
        email: 'admin@medinova.com',
        name: 'Super Admin',
        password: hash,
        role: 'super_admin',
        roleId: superAdminRole?.id || null,
        isActive: true,
      },
    })
    console.log('Created super admin user: admin@medinova.com / admin123')
  } else {
    // ensure existing user gets super_admin role
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { role: 'super_admin', roleId: superAdminRole?.id || null },
    })
    console.log('Updated existing user to super_admin')
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
