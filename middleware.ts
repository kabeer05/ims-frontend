import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

async function verifyJwt(token: string) {
  const secret = new TextEncoder().encode(getRequiredEnv("JWT_ACCESS_TOKEN_SECRET"));
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch (error) {
    console.warn("JWT verification failed:", error);
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("sid")?.value ?? null;
  const path = request.nextUrl.pathname.toLowerCase();

  const publicRoutes = ["/login", "/submit-ticket"];
  const isPublic = publicRoutes.some(route => path.startsWith(route));

  if (!token && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (token) {
    const payload = await verifyJwt(token);
    if (!payload) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    if (path === "/login") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|api).*)"],
};
