import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

export async function GET(req: NextRequest) {
  try {
    const res = await axios.get(`${BACKEND_URL}/user/me`, {
      headers: {
        Cookie: req.headers.get("cookie") || "",
      },
      withCredentials: true,
    });

    return NextResponse.json(res.data, { status: res.status });
  } catch (error: any) {
    const status = error.response?.status || 500;
    const message =
      error.response?.data?.message || "Failed to fetch user details";
    console.error("Error in /api/user/me:", error);

    return NextResponse.json({ success: false, message }, { status });
  }
}
