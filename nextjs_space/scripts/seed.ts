
import { hash } from 'bcryptjs';
import { prisma } from '../lib/db';

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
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

  // Create sample employees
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
    // Monday shifts
    {
      date: new Date(sunday.getTime() + 24 * 60 * 60 * 1000), // Monday
      startTime: '09:00',
      endTime: '17:00',
      breakMinutes: 30,
      employeeId: employee1.id,
      positionId: tier1Position.id,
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
      createdById: admin.id,
      status: 'PUBLISHED' as const,
      color: tier2Position.color,
    },
    // Tuesday shifts
    {
      date: new Date(sunday.getTime() + 2 * 24 * 60 * 60 * 1000), // Tuesday
      startTime: '08:00',
      endTime: '16:00',
      breakMinutes: 30,
      employeeId: employee3.id,
      positionId: tier3Position.id,
      createdById: admin.id,
      status: 'PUBLISHED' as const,
      color: tier3Position.color,
    },
    // Wednesday shifts
    {
      date: new Date(sunday.getTime() + 3 * 24 * 60 * 60 * 1000), // Wednesday
      startTime: '10:00',
      endTime: '18:00',
      breakMinutes: 45,
      employeeId: employee1.id,
      positionId: tier2Position.id,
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

  // Create schedule entry for current week
  await prisma.schedule.upsert({
    where: { weekStart: sunday },
    update: {},
    create: {
      weekStart: sunday,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      publishedBy: admin.id,
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log(`📧 Admin login: admin@shiftscheduler.com / admin123`);
  console.log(`👥 Sample employees created with password: employee123`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
