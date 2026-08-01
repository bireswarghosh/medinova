import { PrismaClient } from '@prisma/client'
const p = new PrismaClient()
const ids = [1505,1447,1450,1425,1384,1473]
const r = await p.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, image: true } })
console.log(JSON.stringify(r.sort((a,b) => a.id - b.id), null, 2))
await p.$disconnect()
