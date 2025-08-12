// app/api/admin/faqs/route.ts
import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

const path = "/incident/admin/faqs";

export function POST(req: NextRequest) {
  return proxyRequest(req, path, "POST");
}

export function PUT(req: NextRequest) {
  return proxyRequest(req, path, "PUT");
}

export function DELETE(req: NextRequest) {
  return proxyRequest(req, path, "DELETE");
}
