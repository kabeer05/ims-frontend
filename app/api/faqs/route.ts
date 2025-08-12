// app/api/faqs/route.ts
import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

export function GET(req: NextRequest) {
  return proxyRequest(req, "/incident/faqs", "GET");
}
