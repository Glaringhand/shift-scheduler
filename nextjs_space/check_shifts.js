const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const startDate = new Date('2025-11-23');
  const endDate = new Date('2025-11-29');
  
  const shifts = await prisma.shift.findMany({
    where: {
      date: {
        gte: startDate,
        lte: endDate,
      }
    },
    select: {
      id: true,
      date: true,
      startTime: true,
      endTime: true,
      status: true,
      employee: {
        select: {
          name: true,
          email: true
        }
      },
      location: {
        select: {
          name: true
        }
      },
      position: {
        select: {
          name: true
        }
      }
    },
    orderBy: [
      { date: 'asc' },
      { startTime: 'asc' }
    ]
  });
  
  console.log(`Found ${shifts.length} shifts for Nov 23-29:`);
  shifts.forEach((shift, index) => {
    console.log(`${index + 1}. ${shift.employee.name} - ${shift.date.toISOString().split('T')[0]} ${shift.startTime}-${shift.endTime} at ${shift.location?.name} (${shift.position?.name}) - ${shift.status}`);
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
