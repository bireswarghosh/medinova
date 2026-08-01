import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
try {
  const r = await prisma.visitorSession.create({
    data: {
      visitorId: 'test' + Date.now(),
      fingerprint: 'abc',
      browser: 'Chrome',
      os: 'Windows',
      deviceType: 'desktop',
      referrer: '',
      language: 'en',
      timezone: 'UTC',
      isBot: false,
      isReturning: false,
      pagesViewed: 0,
      leadScore: 0,
      interests: '[]',
      intentLabel: 'low',
    }
  });
  console.log('OK', r.id);
} catch(e) {
  console.log('ERROR', e.message);
}
await prisma.$disconnect();
