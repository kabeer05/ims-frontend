// /api/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    // Convert formData to plain object and then to FormData again for Axios
    const data = new FormData();
    for (const [key, value] of formData.entries()) {
      data.append(key, value as Blob | string);
    }

    const cookieHeader = req.headers.get("cookie") || "";

    const res = await axios.post(`${BACKEND_URL}/incident/tickets/create`, data, {
      headers: {
        Cookie: cookieHeader,
        // Don't manually set Content-Type – axios will set it with correct boundary
      },
      withCredentials: true,
    });

    return NextResponse.json(res.data, { status: res.status });
  } catch (error: any) {
    console.error("Proxy error (create ticket):", error?.response?.data || error.message);
    const message =
      error?.response?.data?.message || "Internal server error.";
    const status = error?.response?.status || 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}
