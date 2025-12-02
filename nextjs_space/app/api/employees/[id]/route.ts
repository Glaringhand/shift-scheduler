
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadFile, deleteFile } from "@/lib/s3";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    // Allow both ADMIN and MANAGER to update employees
    if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string | null;
    const positionId = formData.get('positionId') as string;
    const locationId = formData.get('locationId') as string;
    const role = formData.get('role') as string;
    const isActive = formData.get('isActive') === 'true';
    const employeeNumber = formData.get('employeeNumber') as string | null;
    const hireDate = formData.get('hireDate') as string | null;
    const contactInfo = formData.get('contactInfo') as string | null;
    const notes = formData.get('notes') as string | null;
    const profilePhotoFile = formData.get('profilePhoto') as File | null;
    const removePhoto = formData.get('removePhoto') === 'true';

    // Managers can only update employees in their own location
    if (session.user.role === 'MANAGER' && session.user.locationId !== locationId) {
      return NextResponse.json({ error: "You can only update employees in your own location" }, { status: 403 });
    }

    // Managers cannot set role to ADMIN
    if (session.user.role === 'MANAGER' && role === 'ADMIN') {
      return NextResponse.json({ error: "You cannot create administrator accounts" }, { status: 403 });
    }

    // Get current employee data
    const currentEmployee = await prisma.user.findUnique({
      where: { id: params.id },
      select: { profilePhoto: true, locationId: true }
    });

    // Additional check: Managers can only update employees from their location
    if (session.user.role === 'MANAGER' && currentEmployee?.locationId !== session.user.locationId) {
      return NextResponse.json({ error: "You can only update employees in your own location" }, { status: 403 });
    }

    // Handle profile photo upload/deletion
    let profilePhotoUrl: string | null | undefined = undefined;
    
    if (removePhoto && currentEmployee?.profilePhoto) {
      // Delete old photo from S3
      try {
        await deleteFile(currentEmployee.profilePhoto);
      } catch (deleteError) {
        console.error('Error deleting old photo:', deleteError);
      }
      profilePhotoUrl = null;
    } else if (profilePhotoFile && profilePhotoFile.size > 0) {
      // Delete old photo if exists
      if (currentEmployee?.profilePhoto) {
        try {
          await deleteFile(currentEmployee.profilePhoto);
        } catch (deleteError) {
          console.error('Error deleting old photo:', deleteError);
        }
      }
      
      // Upload new photo
      try {
        const buffer = Buffer.from(await profilePhotoFile.arrayBuffer());
        const fileName = `profile-photos/${Date.now()}-${profilePhotoFile.name}`;
        profilePhotoUrl = await uploadFile(buffer, fileName);
      } catch (uploadError) {
        console.error('Error uploading profile photo:', uploadError);
      }
    }

    const updateData: any = {
      name,
      email,
      phone: phone || null,
      positionId,
      locationId,
      role: role as any,
      isActive,
      employeeNumber: employeeNumber || null,
      hireDate: hireDate ? new Date(hireDate) : null,
      contactInfo: contactInfo || null,
      notes: notes || null,
    };

    // Only update profilePhoto if we have a new value
    if (profilePhotoUrl !== undefined) {
      updateData.profilePhoto = profilePhotoUrl;
    }

    const employee = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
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
        updatedAt: true,
      }
    });

    return NextResponse.json({ employee });
  } catch (error) {
    console.error("Error updating employee:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Soft delete by deactivating instead of hard delete to preserve shift history
    await prisma.user.update({
      where: { id: params.id, role: 'EMPLOYEE' },
      data: { isActive: false }
    });

    return NextResponse.json({ message: "Employee deactivated successfully" });
  } catch (error) {
    console.error("Error deactivating employee:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
