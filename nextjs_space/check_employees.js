const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const employees = await prisma.user.findMany({
    where: { role: 'EMPLOYEE' },
    select: {
      id: true,
      name: true,
      email: true,
      locationId: true,
      location: {
        select: {
          name: true
        }
      }
    }
  });
  
  console.log('Employees:');
  employees.forEach((emp, index) => {
    console.log(`${index + 1}. ${emp.name} (${emp.email}) - Location: ${emp.location?.name || 'None'} (${emp.locationId})`);
  });
  
  console.log('\n---\n');
  
  // Check Port Saint Lucie employees specifically
  const pslEmployees = employees.filter(e => e.location?.name === 'Port Saint Lucie');
  console.log(`Employees at Port Saint Lucie: ${pslEmployees.length}`);
  pslEmployees.forEach((emp) => {
    console.log(`  - ${emp.name} (${emp.email})`);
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
