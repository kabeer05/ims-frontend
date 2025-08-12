import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

// Different paths for GET vs others
const GET_PATH = "/incident/priority";
const MUTATE_PATH = "/incident/tickets/priority";

export function GET(req: NextRequest) {
  return proxyRequest(req, GET_PATH, "GET");
}

export function POST(req: NextRequest) {
  return proxyRequest(req, MUTATE_PATH, "POST");
}

export function PUT(req: NextRequest) {
  return proxyRequest(req, MUTATE_PATH, "PUT");
}

export function DELETE(req: NextRequest) {
  return proxyRequest(req, MUTATE_PATH, "DELETE");
}
