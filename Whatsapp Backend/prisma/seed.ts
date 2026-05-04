import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash('superadmin123', 10)

  await prisma.user.upsert({
    where: { email: 'superadmin@example.com' },
    update: {},
    create: {
      username: 'superadmin',
      phone: '0000000000',
      email: 'superadmin@example.com',
      password: passwordHash,
      role: Role.SUPERADMIN
    }
  })

  console.log('✅ Super Admin created')
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })