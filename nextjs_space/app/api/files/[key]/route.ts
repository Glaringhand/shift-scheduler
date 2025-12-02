
export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { downloadFile } from "@/lib/s3";

export async function GET(
  request: NextRequest,
  { params }: { params: { key: string } }
) {
  try {
    // Decode the key from URL encoding
    const key = decodeURIComponent(params.key);
    
    if (!key) {
      return NextResponse.json({ error: "File key is required" }, { status: 400 });
    }

    // Get signed URL from S3
    const signedUrl = await downloadFile(key);
    
    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Error getting file URL:", error);
    return NextResponse.json({ error: "Failed to get file URL" }, { status: 500 });
  }
}
