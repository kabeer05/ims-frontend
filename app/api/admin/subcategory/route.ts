import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

const PATH = "/incident/admin/subcategory";

export function GET(req: NextRequest) {
  return proxyRequest(req, PATH, "GET"); // ✅ Uses admin route
}

export function POST(req: NextRequest) {
  return proxyRequest(req, PATH, "POST");
}

export function PUT(req: NextRequest) {
  return proxyRequest(req, PATH, "PUT");
}

export function DELETE(req: NextRequest) {
  return proxyRequest(req, PATH, "DELETE");
}
