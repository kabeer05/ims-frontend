import { NextRequest } from "next/server";
import { proxyRequest } from "@/lib/FAQ"; // Or wherever your proxyRequest is defined

const PATH = "/incident/admin/role"; // This is your backend route to get roles, adjust if needed

export async function GET(req: NextRequest) {
  return proxyRequest(req, PATH, "GET");
}
