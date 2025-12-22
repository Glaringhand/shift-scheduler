
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Filter: Show Core templates OR templates for the user's location
    const whereClause: any = {
      isActive: true,
      OR: [
        { isCore: true },
      ]
    };

    // If user has a location, include templates for that location
    if (session.user.locationId) {
      whereClause.OR.push({ locationId: session.user.locationId });
    }

    // Admins can see everything (optional, or stick to location filter? Let's show all for Admin if no location set?)
    // If Admin has no location, they should see all? Or maybe just all templates?
    // Let's refine: If Admin, show ALL active templates so they can manage them.
    if (session.user.role === 'ADMIN') {
      const templates = await prisma.shiftTemplate.findMany({
        where: { isActive: true },
        include: { position: true, location: true },
        orderBy: [{ isCore: 'desc' }, { name: 'asc' }],
      });
      return NextResponse.json(templates);
    }

    const templates = await prisma.shiftTemplate.findMany({
      where: whereClause,
      include: {
        position: true,
        location: true
      },
      orderBy: [{ isCore: 'desc' }, { name: 'asc' }],
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error('Error fetching shift templates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch shift templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    // Allow ADMIN and MANAGER to create templates
    if (!session || !session.user || !['ADMIN', 'MANAGER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, startTime, endTime, breakMinutes, color, positionId, isCore, locationId } = body;

    // Validation
    if (!name || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Name, start time, and end time are required' },
        { status: 400 }
      );
    }

    // Permission Logic
    let finalIsCore = false;
    let finalLocationId = locationId;

    if (session.user.role === 'ADMIN') {
      finalIsCore = !!isCore;
      // If Core, force locationId to null
      if (finalIsCore) {
        finalLocationId = null;
      }
    } else {
      // MANAGER can only create Local templates for their location
      finalIsCore = false;
      finalLocationId = session.user.locationId;
      if (!finalLocationId) {
        return NextResponse.json({ error: 'Managers must have a location to create templates' }, { status: 400 });
      }
    }

    const template = await prisma.shiftTemplate.create({
      data: {
        name,
        startTime,
        endTime,
        breakMinutes: parseInt(breakMinutes) || 0,
        color: color || '#3B82F6',
        positionId: positionId || null,
        isCore: finalIsCore,
        locationId: finalLocationId,
      },
      include: {
        position: true,
        location: true,
      },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error: any) {
    console.error('Error creating shift template:', error);

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'A template with this name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create shift template' },
      { status: 500 }
    );
  }
}
