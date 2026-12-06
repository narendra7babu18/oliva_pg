import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage, getPool } from "@/lib/database";
import { isValidDateNotAfterToday } from "@/lib/date-validation";
import { appendExcel, readExcel } from "@/lib/excel";

const monthlyRates = {
  "1 Sharing": { "Non-AC": 24000, AC: 25000 },
  "2 Sharing": { "Non-AC": 15000, AC: 16000 },
  "3 Sharing": { "Non-AC": 11500, AC: 12500 },
} as const;
const sharingOptions = ["1 Sharing", "2 Sharing", "3 Sharing"] as const;
const roomTypeOptions = ["AC", "Non-AC"] as const;

export async function GET(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Joining application authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user || user.role !== "resident") {
    return NextResponse.json({ error: "Sign in to view your joining application." }, { status: 401 });
  }

  const records = readExcel("Registrations").filter(record => record["Resident ID"] === user.id);
  const record = records[records.length - 1];
  if (!record) {
    return NextResponse.json({ application: null }, { headers: { "Cache-Control": "private, no-store" } });
  }

  return NextResponse.json({
    application: {
      applicationId: String(record["Application ID"] ?? ""),
      fullName: String(record["Full Name"] ?? ""),
      phone: String(record.Phone ?? ""),
      email: String(record.Email ?? ""),
      aadhaarLast4: String(record["Aadhaar Last 4"] ?? record["ID Reference Last 4"] ?? ""),
      sharing: String(record.Sharing ?? ""),
      roomType: String(record.RoomType ?? ""),
      roomNumber: String(record["Room Number"] ?? ""),
      joiningDate: String(record["Joining Date"] ?? ""),
      roomFeatures: String(record["Room Features"] ?? ""),
      monthlyRent: Number(record["Monthly Rent"] ?? 0),
      status: String(record.Status ?? "Under review"),
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Joining application authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user || user.role !== "resident") {
    return NextResponse.json({ error: "Sign in before submitting a joining application." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid joining application details." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Enter valid joining application details." }, { status: 400 });
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const roomNumber = typeof body.roomNumber === "string" ? body.roomNumber.trim() : "";
  const aadhaarLast4 = typeof body.aadhaarLast4 === "string" ? body.aadhaarLast4 : "";
  const profilePhoto = typeof body.profilePhoto === "string" ? body.profilePhoto : "";
  const photoConsent = body.photoConsent === true;
  const roomFeatures = typeof body.roomFeatures === "string" ? body.roomFeatures.trim() : "";
  const sharing = sharingOptions.find(value => value === body.sharing);
  const roomType = roomTypeOptions.find(value => value === body.roomType);
  const joiningDate = typeof body.joiningDate === "string" ? body.joiningDate : "";
  const photoMatch = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(profilePhoto);
  const photoBytes = photoMatch ? Buffer.from(photoMatch[1], "base64") : null;

  if (
    !fullName || fullName.length > 120 || !/^[6-9]\d{9}$/.test(phone)
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !/^\d{4}$/.test(aadhaarLast4)
    || !photoConsent
    || !photoBytes || photoBytes.length < 4 || photoBytes.length > 900_000
    || !photoMatch || photoBytes.toString("base64") !== photoMatch[1]
    || photoBytes[0] !== 0xff || photoBytes[1] !== 0xd8 || photoBytes[2] !== 0xff
    || photoBytes[photoBytes.length - 2] !== 0xff || photoBytes[photoBytes.length - 1] !== 0xd9
    || !sharing || !roomType || !/^\d{1,20}$/.test(roomNumber)
    || !roomFeatures || roomFeatures.length > 300
    || !isValidDateNotAfterToday(joiningDate)
  ) {
    return NextResponse.json({ error: "Enter valid resident and room details, then provide Aadhaar digits and a captured profile photo." }, { status: 400 });
  }

  if (readExcel("Registrations").some(record => record["Resident ID"] === user.id)) {
    return NextResponse.json({ error: "You already have a joining application on file." }, { status: 409 });
  }

  try {
    const profile = await getPool().query(
      "UPDATE resident_profiles SET photo_url = $1 WHERE user_id = $2",
      [profilePhoto, user.id],
    );
    if (profile.rowCount !== 1) {
      return NextResponse.json({ error: "Could not find your resident profile. Contact management." }, { status: 409 });
    }
  } catch (error) {
    console.error("Profile photo save failed:", error);
    return NextResponse.json({ error: "Could not save your profile photo. Please try again." }, { status: 503 });
  }

  const applicationId = `OLV-${Date.now().toString().slice(-8)}`;
  const monthlyRent = monthlyRates[sharing][roomType];
  try {
    appendExcel("Registrations", {
      Timestamp: new Date().toISOString(),
      "Application ID": applicationId,
      "Resident ID": user.id,
      "Full Name": fullName,
      Phone: phone,
      Email: email,
      "Aadhaar Last 4": aadhaarLast4,
      "Profile Photo Consent": photoConsent,
      "Profile Photo Consent Timestamp": new Date().toISOString(),
      Sharing: sharing,
      RoomType: roomType,
      "Room Number": roomNumber,
      "Room Features": roomFeatures,
      "Monthly Rent": monthlyRent,
      "Joining Date": joiningDate,
      Status: "Under review",
    });
  } catch (error) {
    console.error("Joining application save failed:", error);
    return NextResponse.json({ error: "Could not save your joining application. Please try again." }, { status: 503 });
  }

  return NextResponse.json({
    applicationId,
    status: "Under review",
    residentName: fullName,
    roomNumber,
    monthlyRent,
  }, { status: 201 });
}
