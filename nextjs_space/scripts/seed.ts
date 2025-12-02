
import { hash } from 'bcryptjs';
import { prisma } from '../lib/db';

async function main() {
  console.log('🌱 Seeding database...');

  // Create locations first
  const portStLucie = await prisma.location.upsert({
    where: { name: 'Port Saint Lucie' },
    update: {},
    create: {
      name: 'Port Saint Lucie',
      address: '1234 Main St, Port Saint Lucie, FL 34952',
      phone: '+1-772-555-0001',
    },
  });

  const ocala = await prisma.location.upsert({
    where: { name: 'Ocala' },
    update: {},
    create: {
      name: 'Ocala',
      address: '5678 Oak Ave, Ocala, FL 34470',
      phone: '+1-352-555-0002',
    },
  });

  const puntaGorda = await prisma.location.upsert({
    where: { name: 'Punta Gorda' },
    update: {},
    create: {
      name: 'Punta Gorda',
      address: '9101 Harbor Blvd, Punta Gorda, FL 33950',
      phone: '+1-941-555-0003',
    },
  });

  const rivieraBeach = await prisma.location.upsert({
    where: { name: 'Riviera Beach' },
    update: {},
    create: {
      name: 'Riviera Beach',
      address: '2468 Beach Rd, Riviera Beach, FL 33404',
      phone: '+1-561-555-0004',
    },
  });

  const statesville = await prisma.location.upsert({
    where: { name: 'Statesville' },
    update: {},
    create: {
      name: 'Statesville',
      address: '1357 Center St, Statesville, NC 28677',
      phone: '+1-704-555-0005',
    },
  });

  const florence = await prisma.location.upsert({
    where: { name: 'Florence' },
    update: {},
    create: {
      name: 'Florence',
      address: '8642 Industrial Dr, Florence, SC 29501',
      phone: '+1-843-555-0006',
    },
  });

  // Create admin user (no location restriction)
  const adminPassword = await hash('admin123', 12);
  const testPassword = await hash('johndoe123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@shiftscheduler.com' },
    update: {},
    create: {
      email: 'admin@shiftscheduler.com',
      name: 'System Administrator',
      password: adminPassword,
      role: 'ADMIN',
      phone: '+1-555-0001',
    },
  });

  // Create test user for authentication testing (hidden from user responses)
  const testUser = await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: {},
    create: {
      email: 'john@doe.com',
      name: 'John Doe',
      password: testPassword,
      role: 'ADMIN',
      phone: '+1-555-0000',
    },
  });

  // Create manager users for different locations
  const manager1Password = await hash('manager123', 12);
  const manager1 = await prisma.user.upsert({
    where: { email: 'manager.psl@company.com' },
    update: {},
    create: {
      email: 'manager.psl@company.com',
      name: 'Lisa Martinez',
      password: manager1Password,
      role: 'MANAGER',
      phone: '+1-772-555-1000',
      locationId: portStLucie.id,
    },
  });

  const manager2Password = await hash('manager123', 12);
  const manager2 = await prisma.user.upsert({
    where: { email: 'manager.ocala@company.com' },
    update: {},
    create: {
      email: 'manager.ocala@company.com',
      name: 'Robert Chen',
      password: manager2Password,
      role: 'MANAGER',
      phone: '+1-352-555-1001',
      locationId: ocala.id,
    },
  });

  // Create sample employees for different locations
  const employee1Password = await hash('employee123', 12);
  const employee2Password = await hash('employee123', 12);
  const employee3Password = await hash('employee123', 12);

  const employee1 = await prisma.user.upsert({
    where: { email: 'sarah.johnson@company.com' },
    update: {},
    create: {
      email: 'sarah.johnson@company.com',
      name: 'Sarah Johnson',
      password: employee1Password,
      role: 'EMPLOYEE',
      phone: '+1-555-1001',
      locationId: portStLucie.id,
    },
  });

  const employee2 = await prisma.user.upsert({
    where: { email: 'mike.davis@company.com' },
    update: {},
    create: {
      email: 'mike.davis@company.com',
      name: 'Mike Davis',
      password: employee2Password,
      role: 'EMPLOYEE',
      phone: '+1-555-1002',
      locationId: portStLucie.id,
    },
  });

  const employee3 = await prisma.user.upsert({
    where: { email: 'emma.wilson@company.com' },
    update: {},
    create: {
      email: 'emma.wilson@company.com',
      name: 'Emma Wilson',
      password: employee3Password,
      role: 'EMPLOYEE',
      phone: '+1-555-1003',
      locationId: ocala.id,
    },
  });

  // Create positions
  const tier1Position = await prisma.position.upsert({
    where: { name: 'IT Support Tier1' },
    update: {},
    create: {
      name: 'IT Support Tier1',
      description: 'First-line support for basic technical issues',
      color: '#10B981', // Green
    },
  });

  const tier2Position = await prisma.position.upsert({
    where: { name: 'IT Support Tier2' },
    update: {},
    create: {
      name: 'IT Support Tier2',
      description: 'Advanced troubleshooting and escalation support',
      color: '#3B82F6', // Blue
    },
  });

  const tier3Position = await prisma.position.upsert({
    where: { name: 'IT Support Tier3' },
    update: {},
    create: {
      name: 'IT Support Tier3',
      description: 'Expert-level technical support and system architecture',
      color: '#F59E0B', // Amber
    },
  });

  const leadPosition = await prisma.position.upsert({
    where: { name: 'IT Support Lead' },
    update: {},
    create: {
      name: 'IT Support Lead',
      description: 'Lead and coordinate support team operations',
      color: '#8B5CF6', // Purple
    },
  });

  const managerPosition = await prisma.position.upsert({
    where: { name: 'IT Manager' },
    update: {},
    create: {
      name: 'IT Manager',
      description: 'Manage IT department and strategic initiatives',
      color: '#EF4444', // Red
    },
  });

  // Create sample shifts for current week
  const today = new Date();
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay()); // Get Sunday of current week

  const sampleShifts = [
    // Monday shifts - Port Saint Lucie
    {
      date: new Date(sunday.getTime() + 24 * 60 * 60 * 1000), // Monday
      startTime: '09:00',
      endTime: '17:00',
      breakMinutes: 30,
      employeeId: employee1.id,
      positionId: tier1Position.id,
      locationId: portStLucie.id,
      createdById: admin.id,
      status: 'PUBLISHED' as const,
      color: tier1Position.color,
    },
    {
      date: new Date(sunday.getTime() + 24 * 60 * 60 * 1000), // Monday
      startTime: '11:00',
      endTime: '19:00',
      breakMinutes: 60,
      employeeId: employee2.id,
      positionId: tier2Position.id,
      locationId: portStLucie.id,
      createdById: admin.id,
      status: 'PUBLISHED' as const,
      color: tier2Position.color,
    },
    // Tuesday shifts - Ocala
    {
      date: new Date(sunday.getTime() + 2 * 24 * 60 * 60 * 1000), // Tuesday
      startTime: '08:00',
      endTime: '16:00',
      breakMinutes: 30,
      employeeId: employee3.id,
      positionId: tier3Position.id,
      locationId: ocala.id,
      createdById: admin.id,
      status: 'PUBLISHED' as const,
      color: tier3Position.color,
    },
    // Wednesday shifts - Port Saint Lucie
    {
      date: new Date(sunday.getTime() + 3 * 24 * 60 * 60 * 1000), // Wednesday
      startTime: '10:00',
      endTime: '18:00',
      breakMinutes: 45,
      employeeId: employee1.id,
      positionId: tier2Position.id,
      locationId: portStLucie.id,
      createdById: admin.id,
      status: 'DRAFT' as const,
      color: tier2Position.color,
    },
    {
      date: new Date(sunday.getTime() + 3 * 24 * 60 * 60 * 1000), // Wednesday
      startTime: '14:00',
      endTime: '22:00',
      breakMinutes: 60,
      employeeId: employee2.id,
      positionId: leadPosition.id,
      locationId: portStLucie.id,
      createdById: admin.id,
      status: 'DRAFT' as const,
      color: leadPosition.color,
    },
  ];

  for (const shift of sampleShifts) {
    // Calculate total hours
    const startHour = parseInt(shift.startTime.split(':')[0]);
    const startMinute = parseInt(shift.startTime.split(':')[1]);
    const endHour = parseInt(shift.endTime.split(':')[0]);
    const endMinute = parseInt(shift.endTime.split(':')[1]);
    
    const totalMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute) - shift.breakMinutes;
    const totalHours = totalMinutes / 60;

    await prisma.shift.upsert({
      where: {
        id: `${shift.employeeId}_${shift.date.toISOString().split('T')[0]}_${shift.startTime}`,
      },
      update: {},
      create: {
        ...shift,
        totalHours,
      },
    });
  }

  // Create sample time-off requests
  await prisma.timeOffRequest.upsert({
    where: {
      id: 'sample-request-1',
    },
    update: {},
    create: {
      id: 'sample-request-1',
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
      endDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
      reason: 'Doctor appointment',
      status: 'PENDING',
      employeeId: employee1.id,
    },
  });

  await prisma.timeOffRequest.upsert({
    where: {
      id: 'sample-request-2',
    },
    update: {},
    create: {
      id: 'sample-request-2',
      startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // Next week + 3 days
      endDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000),
      reason: 'Personal day',
      status: 'APPROVED',
      employeeId: employee2.id,
      adminNotes: 'Approved - sufficient coverage available',
    },
  });

  // Create schedule entries for current pay period (both weeks, per location with shifts)
  const secondWeekSunday = new Date(sunday);
  secondWeekSunday.setDate(secondWeekSunday.getDate() + 7);

  // Port Saint Lucie - First week
  await prisma.schedule.upsert({
    where: { 
      weekStart_locationId: {
        weekStart: sunday,
        locationId: portStLucie.id
      }
    },
    update: {},
    create: {
      weekStart: sunday,
      locationId: portStLucie.id,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      publishedBy: admin.id,
    },
  });

  // Port Saint Lucie - Second week
  await prisma.schedule.upsert({
    where: { 
      weekStart_locationId: {
        weekStart: secondWeekSunday,
        locationId: portStLucie.id
      }
    },
    update: {},
    create: {
      weekStart: secondWeekSunday,
      locationId: portStLucie.id,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      publishedBy: admin.id,
    },
  });

  // Ocala - First week
  await prisma.schedule.upsert({
    where: { 
      weekStart_locationId: {
        weekStart: sunday,
        locationId: ocala.id
      }
    },
    update: {},
    create: {
      weekStart: sunday,
      locationId: ocala.id,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      publishedBy: admin.id,
    },
  });

  // Ocala - Second week
  await prisma.schedule.upsert({
    where: { 
      weekStart_locationId: {
        weekStart: secondWeekSunday,
        locationId: ocala.id
      }
    },
    update: {},
    create: {
      weekStart: secondWeekSunday,
      locationId: ocala.id,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      publishedBy: admin.id,
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log(`📧 Admin login: admin@shiftscheduler.com / admin123`);
  console.log(`📧 Manager login: manager.psl@company.com or manager.ocala@company.com / manager123`);
  console.log(`👥 Sample employees created with password: employee123`);
  console.log(`📍 Locations: Port Saint Lucie, Ocala, Punta Gorda, Riviera Beach, Statesville, Florence`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
