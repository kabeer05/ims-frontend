// lib/FAQ.ts
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:4000";

export async function proxyRequest(
  req: NextRequest,
  path: string,
  methodOverride?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"
) {
  const method = methodOverride || req.method;
  const url = new URL(req.url);
  const query = url.searchParams.toString();
  const fullURL = `${BACKEND_URL}${path}${query ? `?${query}` : ""}`;

  try {
    const body = method === "GET" ? undefined : await req.text();

    const res = await fetch(fullURL, {
      method,
      headers: {
        "Content-Type": "application/json",
        Cookie: req.headers.get("cookie") || "",
      },
      credentials: "include",
      body,
    });

    const contentType = res.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      const text = await res.text();
      console.error("Non-JSON response from backend:", text);
      return NextResponse.json(
        { success: false, message: "Backend returned non-JSON response." },
        { status: res.status }
      );
    }

    const json = await res.json();
    return NextResponse.json(json, { status: res.status });
  } catch (err) {
    console.error("Proxy error:", err);
    return NextResponse.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}
