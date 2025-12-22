
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, startTime, endTime, breakMinutes, color, positionId, isActive } = body;

    const template = await prisma.shiftTemplate.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(startTime && { startTime }),
        ...(endTime && { endTime }),
        ...(breakMinutes !== undefined && { breakMinutes: parseInt(breakMinutes) }),
        ...(color && { color }),
        ...(positionId !== undefined && { positionId: positionId || null }),
        ...(isActive !== undefined && { isActive }),
        ...(body.isCore !== undefined && { isCore: body.isCore }),
        ...(body.locationId !== undefined && { locationId: body.locationId || null }),
      },
      include: {
        position: true,
      },
    });

    return NextResponse.json(template);
  } catch (error: any) {
    console.error('Error updating shift template:', error);

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'A template with this name already exists' },
        { status: 409 }
      );
    }

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update shift template' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || !['ADMIN', 'MANAGER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if template exists and check permissions
    const template = await prisma.shiftTemplate.findUnique({
      where: { id: params.id },
      select: { isCore: true }
    });

    if (!template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    // Managers cannot delete Core templates
    if (session.user.role === 'MANAGER' && template.isCore) {
      return NextResponse.json(
        { error: 'Managers cannot delete Core templates. Please contact an Administrator.' },
        { status: 403 }
      );
    }

    // Soft delete by setting isActive to false
    await prisma.shiftTemplate.update({
      where: { id: params.id },
      data: { isActive: false },
    });

    return NextResponse.json({ message: 'Template deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting shift template:', error);

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to delete shift template' },
      { status: 500 }
    );
  }
}
