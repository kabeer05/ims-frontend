import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

const PATH = "/incident/admin/priority";

export function GET(req: NextRequest) {
  return proxyRequest(req, PATH, "GET");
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
