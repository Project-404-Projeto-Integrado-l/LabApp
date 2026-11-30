import { NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/supabase-server";

export async function GET() {
  try {
    const { userId, profile } = await getAuthenticatedProfile();
    return NextResponse.json({ userId, profile });
  } catch {
    return NextResponse.json({ userId: null, profile: null });
  }
}
