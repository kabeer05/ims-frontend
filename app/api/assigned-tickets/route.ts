import { proxyRequest } from "@/lib/FAQ";
import { NextRequest } from "next/server";

const PATH = "/incident/tickets/all"; // points to your backend base ticket route

export function GET(req: NextRequest) {
  return proxyRequest(req, PATH, "GET"); // maps to /ticket (getIncidentList)
}

