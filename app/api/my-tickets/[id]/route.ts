import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  req: NextRequest,
  context: { params: { id?: string } }
) {
  const { params } = await Promise.resolve(context)
  const id = params?.id

  if (!id) {
    return NextResponse.json({ success: false, message: 'Missing ID' }, { status: 400 })
  }

  try {
    const res = await fetch(`http://localhost:4000/incident/tickets/${id}`, {
      headers: {
        cookie: req.headers.get('cookie') || '',
      },
    })

    const data = await res.json()

    if (!data.success || !data.data) {
      return NextResponse.json({ success: false, message: 'Ticket not found' }, { status: 404 })
    }

    const ticket = data.data

    // Build timeline from logs
    const timeline = (ticket.logs || []).map((log: any) => ({
      id: log.id,
      action: log.action,
      details: log.details,
      performed_by: log.performed_by,
      created_at: log.created_at,
    }))

    return NextResponse.json({
      success: true,
      data: {
        ticket,
        messages: [], // optionally populate if you have comments endpoint
        timeline,
      },
    })
  } catch (err) {
    console.error('Error fetching ticket:', err)
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 })
  }
}

export async function POST(
  req: NextRequest,
  context: { params: { id?: string } }
) {
  const { params } = await Promise.resolve(context)
  const id = params?.id

  if (!id) {
    return NextResponse.json({ success: false, message: 'Missing ID' }, { status: 400 })
  }

  try {
    const body = await req.json()

    const res = await fetch(`http://localhost:4000/incident/tickets/${id}/comment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: req.headers.get('cookie') || '',
      },
      body: JSON.stringify(body),
    })

    const data = await res.json()

    if (!data.success) {
      return NextResponse.json({ success: false, message: 'Failed to post comment' }, { status: 400 })
    }

    return NextResponse.json({ success: true, data: data.data })
  } catch (err) {
    console.error('Error posting comment:', err)
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 })
  }
}
