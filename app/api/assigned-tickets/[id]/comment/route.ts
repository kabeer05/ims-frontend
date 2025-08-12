import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const res = await fetch(`http://localhost:4000/incident/tickets/${params.id}/comment`, {
    headers: {
      Cookie: req.headers.get("cookie") || "",
    },
    credentials: "include",
  })

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}


export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const form = await req.formData()

  const comment = form.get("comment")
  const file = form.get("attachments") as File | null // ✅ match frontend

  const backendForm = new FormData()
  backendForm.append("comment", comment as string)
  if (file) backendForm.append("attachments", file)

  const res = await fetch(`http://localhost:4000/incident/tickets/${params.id}/comment`, {
    method: "POST",
    headers: {
      Cookie: req.headers.get("cookie") || "", // ✅ pass session
    },
    body: backendForm,
  })

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}
