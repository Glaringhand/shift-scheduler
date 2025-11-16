
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const employees = await prisma.user.findMany({
      where: { role: 'EMPLOYEE' },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        isActive: true,
        createdAt: true,
        positionId: true,
        position: {
          select: {
            id: true,
            name: true,
            color: true,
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
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ employees });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, email, phone, positionId, sendInvite = true } = body;

    if (!name || !email) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }

    if (!positionId) {
      return NextResponse.json({ error: "Position is required" }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json({ error: "User already exists with this email" }, { status: 400 });
    }

    // Generate temporary password
    const tempPassword = Math.random().toString(36).substring(2, 10);

    const employee = await prisma.user.create({
      data: {
        email,
        name,
        phone: phone || null,
        positionId,
        password: null, // Will be set when user accepts invitation
        role: 'EMPLOYEE',
        inviteToken: Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2),
        inviteExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        positionId: true,
        position: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        isActive: true,
        createdAt: true,
        inviteToken: true,
      }
    });

    // TODO: Send invitation email (for now just return the temp password)
    return NextResponse.json({
      message: "Employee created successfully",
      employee,
      tempPassword, // In production, this would be sent via email
    });

  } catch (error) {
    console.error("Error creating employee:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
