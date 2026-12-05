import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage, getPool } from "@/lib/database";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Profile authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user || user.role !== "resident") {
    return NextResponse.json({ error: "Resident access is required." }, { status: 403 });
  }

  try {
    const result = await getPool().query(
      "SELECT photo_url FROM resident_profiles WHERE user_id = $1",
      [user.id],
    );
    return NextResponse.json(
      { profilePhoto: result.rows[0]?.photo_url ?? null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Profile photo retrieval failed:", error);
    return NextResponse.json({ error: "Could not load your profile photo." }, { status: 503 });
  }
}
