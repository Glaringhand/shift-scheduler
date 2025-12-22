import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

// GET /api/positions/[id]
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const position = await prisma.position.findUnique({
            where: { id: params.id },
        });

        if (!position) {
            return NextResponse.json({ error: "Position not found" }, { status: 404 });
        }

        return NextResponse.json({ position });
    } catch (error) {
        console.error("Error fetching position:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// PUT /api/positions/[id] (Using PUT or PATCH for update)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== 'ADMIN') {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        const { id } = params;
        const body = await request.json();
        const { name, description, color, isActive } = body;

        const position = await prisma.position.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(description !== undefined && { description }), // allow clearing description
                ...(color && { color }),
                ...(isActive !== undefined && { isActive }),
            },
        });

        return NextResponse.json({ position });
    } catch (error) {
        console.error("Error updating position:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

// DELETE /api/positions/[id]
export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user || session.user.role !== 'ADMIN') {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        const { id } = params;

        // Dissociate position from users/templates and DELETE associated shifts
        // (Position is required on Shift, so we must delete shifts to delete usage)
        await prisma.$transaction([
            prisma.user.updateMany({
                where: { positionId: id },
                data: { positionId: null }
            }),
            prisma.shiftTemplate.updateMany({
                where: { positionId: id },
                data: { positionId: null }
            }),
            prisma.shift.deleteMany({
                where: { positionId: id }
            })
        ]);

        await prisma.position.delete({
            where: { id },
        });

        return NextResponse.json({ message: "Position deleted successfully" });
    } catch (error) {
        console.error("Error deleting position:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
