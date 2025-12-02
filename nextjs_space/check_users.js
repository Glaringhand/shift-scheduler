require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUser() {
  try {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: 'altimang', mode: 'insensitive' } },
          { name: { contains: 'altimang', mode: 'insensitive' } }
        ]
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        locationId: true,
        isActive: true,
        location: {
          select: {
            name: true
          }
        }
      }
    });
    
    console.log('Altimang user(s):', JSON.stringify(users, null, 2));
    
    // Also check all locations
    const locations = await prisma.location.findMany({
      select: {
        id: true,
        name: true,
        isActive: true
      }
    });
    console.log('\nAll locations:', JSON.stringify(locations, null, 2));
    
    // Check all users to see who is a manager
    const managers = await prisma.user.findMany({
      where: {
        role: 'MANAGER'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        locationId: true,
        location: {
          select: {
            name: true
          }
        }
      }
    });
    console.log('\nAll MANAGER users:', JSON.stringify(managers, null, 2));
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('Error:', error.message);
    await prisma.$disconnect();
    process.exit(1);
  }
}

checkUser();
