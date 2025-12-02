
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadFile } from "@/lib/s3";
import { hash } from "bcryptjs";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get location filter from query params
    const { searchParams } = new URL(request.url);
    const locationId = searchParams.get('locationId');
    const includeInactive = searchParams.get('includeInactive') === 'true';

    // Build where clause based on role and filters
    const whereClause: any = {};
    
    // Only show active employees by default
    if (!includeInactive) {
      whereClause.isActive = true;
    }
    
    // Role-based filtering
    if (session.user.role === 'EMPLOYEE') {
      // Employees can only see users from their own location
      whereClause.locationId = session.user.locationId;
    } else if (session.user.role === 'MANAGER') {
      // Managers can only see users from their location
      whereClause.locationId = session.user.locationId;
    } else if (session.user.role === 'ADMIN') {
      // Admins can see all users, but can filter by location
      if (locationId && locationId !== 'all') {
        whereClause.locationId = locationId;
      }
    }

    const employees = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        employeeNumber: true,
        hireDate: true,
        profilePhoto: true,
        contactInfo: true,
        notes: true,
        positionId: true,
        locationId: true,
        position: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        assignedShifts: {
          select: {
            id: true,
            date: true,
            startTime: true,
            endTime: true,
            totalHours: true,
          },
          orderBy: { date: 'desc' },
          take: 5,
        },
        timeOffRequests: {
          select: {
            id: true,
            startDate: true,
            endDate: true,
            status: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 3,
        },
      },
      orderBy: { employeeNumber: 'asc' },
    });

    return NextResponse.json({ employees });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// Helper function to generate employee number
async function generateEmployeeNumber(): Promise<string> {
  const lastEmployee = await prisma.user.findFirst({
    where: {
      role: 'EMPLOYEE',
      employeeNumber: { not: null },
    },
    orderBy: { employeeNumber: 'desc' },
    select: { employeeNumber: true },
  });

  if (!lastEmployee?.employeeNumber) {
    return 'EMP001';
  }

  // Extract number from format EMP001
  const lastNumber = parseInt(lastEmployee.employeeNumber.replace('EMP', ''));
  const nextNumber = lastNumber + 1;
  return `EMP${nextNumber.toString().padStart(3, '0')}`;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    // Allow both ADMIN and MANAGER to create employees
    if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string | null;
    const positionId = formData.get('positionId') as string;
    const locationId = formData.get('locationId') as string;
    const role = formData.get('role') as string || 'EMPLOYEE';
    const password = formData.get('password') as string | null;
    const employeeNumber = formData.get('employeeNumber') as string | null;
    const hireDate = formData.get('hireDate') as string | null;
    const contactInfo = formData.get('contactInfo') as string | null;
    const notes = formData.get('notes') as string | null;
    const profilePhotoFile = formData.get('profilePhoto') as File | null;

    if (!name || !email) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }

    if (!positionId) {
      return NextResponse.json({ error: "Position is required" }, { status: 400 });
    }

    if (!locationId) {
      return NextResponse.json({ error: "Location is required" }, { status: 400 });
    }

    // Managers can only create employees for their own location
    if (session.user.role === 'MANAGER' && session.user.locationId !== locationId) {
      return NextResponse.json({ error: "You can only create employees for your own location" }, { status: 403 });
    }

    // Managers cannot create ADMIN users
    if (session.user.role === 'MANAGER' && role === 'ADMIN') {
      return NextResponse.json({ error: "You cannot create administrator accounts" }, { status: 403 });
    }

    if (!password) {
      return NextResponse.json({ error: "Password is required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json({ error: "User already exists with this email" }, { status: 400 });
    }

    // Generate employee number if not provided
    const finalEmployeeNumber = employeeNumber || await generateEmployeeNumber();

    // Hash the password
    const hashedPassword = await hash(password, 10);

    // Upload profile photo if provided
    let profilePhotoUrl: string | null = null;
    if (profilePhotoFile && profilePhotoFile.size > 0) {
      try {
        const buffer = Buffer.from(await profilePhotoFile.arrayBuffer());
        const fileName = `profile-photos/${Date.now()}-${profilePhotoFile.name}`;
        profilePhotoUrl = await uploadFile(buffer, fileName);
      } catch (uploadError) {
        console.error('Error uploading profile photo:', uploadError);
        // Continue without photo if upload fails
      }
    }

    const employee = await prisma.user.create({
      data: {
        email,
        name,
        phone: phone || null,
        positionId,
        locationId,
        employeeNumber: finalEmployeeNumber,
        hireDate: hireDate ? new Date(hireDate) : null,
        contactInfo: contactInfo || null,
        notes: notes || null,
        profilePhoto: profilePhotoUrl,
        password: hashedPassword,
        role: role as any, // Set the role from form data
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        employeeNumber: true,
        hireDate: true,
        profilePhoto: true,
        contactInfo: true,
        notes: true,
        positionId: true,
        locationId: true,
        position: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        isActive: true,
        createdAt: true,
      }
    });

    return NextResponse.json({
      message: "Employee created successfully",
      employee,
    });

  } catch (error) {
    console.error("Error creating employee:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
