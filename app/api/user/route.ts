import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

const BASE_PATH = "/incident/admin/user";

export function GET(req: NextRequest) {
  return proxyRequest(req, BASE_PATH, "GET");
}

export function POST(req: NextRequest) {
  return proxyRequest(req, BASE_PATH, "POST");
}

export function PUT(req: NextRequest) {
  return proxyRequest(req, BASE_PATH, "PUT");
}

export function DELETE(req: NextRequest) {
  return proxyRequest(req, BASE_PATH, "DELETE");
}

export async function PATCH(req: NextRequest) {
  return proxyRequest(req, BASE_PATH, "PATCH");
}

