'use client'

import { JSX, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Download } from 'lucide-react'

type Ticket = {
  category_name: any
  category_id: any
  id: number
  subject: string
  created_at: string
  priority_id: number
  status_id: number
  sla_response_due?: string | null
sla_resolution_due?: string | null
escalated?: boolean
  assigned_to?: {
   id: string
  name: string
  email: string
} | null

  created_by?: {
  id: string
  name: string
  email: string
} | null

  first_response_at?: string | null
  resolved_at?: string | null
}

type Status = {
  id: number
  name: string
}

type Category = {
  id: number
  name: string
}

type Priority = {
  id: number
  name: string
}

export default function AssignedTicketList() {
  const router = useRouter()
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [statusMap, setStatusMap] = useState<Record<number, string>>({})
  const [priorityMap, setPriorityMap] = useState<Record<number, string>>({})
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<Category[]>([]);
  const [commentsMap, setCommentsMap] = useState<Record<number, any[]>>({});
  const categoryMap = Object.fromEntries(
  categories.map((c) => [c.id, c.name])
);



  useEffect(() => {
  async function fetchData() {
    try {
      setLoading(true)

      const [ticketRes, statusRes, priorityRes, categoryRes] = await Promise.all([
        fetch('/api/assigned-tickets', { credentials: 'include' }),
        fetch('/api/status', { credentials: 'include' }),
        fetch('/api/priority', { credentials: 'include' }),
        fetch('/api/categories', { credentials: 'include' }) // ✅
      ])

      const [ticketJson, statusJson, priorityJson, categoryJson] = await Promise.all([
        ticketRes.json(),
        statusRes.json(),
        priorityRes.json(),
        categoryRes.json() // ✅
      ])

      if (ticketJson.success) {
  setTickets(ticketJson.data);

  // Fetch comments for all tickets
  const commentResponses = await Promise.all(
  ticketJson.data.map((ticket: Ticket) =>
    fetch(`/api/assigned-tickets/${ticket.id}/comment`, {
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => ({ id: ticket.id, comments: data.data || [] }))
  )
);


  // Map ticketId => comments[]
  const commentMap: Record<number, any[]> = {};
  commentResponses.forEach((res) => {
    commentMap[res.id] = res.comments;
  });

  setCommentsMap(commentMap);
}

      if (statusJson.success) setStatusMap(Object.fromEntries(statusJson.data.map((s: Status) => [s.id, s.name])))
      if (priorityJson.success) setPriorityMap(Object.fromEntries(priorityJson.data.map((p: Priority) => [p.id, p.name])))
      if (categoryJson.success) setCategories(categoryJson.data) // ✅
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  fetchData()
}, [])

function hasResponderCommented(ticket: Ticket): boolean {
  const comments = commentsMap[ticket.id] || [];
  return comments.some(comment => comment.commenter?.id !== ticket.created_by?.id);
}


  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject?.toLowerCase().includes(search.toLowerCase())
    const matchesStatus =
      statusFilter === 'All' ||
      statusMap[ticket.status_id] === statusFilter

    return matchesSearch && matchesStatus
  })

  function exportToCSV(tickets: Ticket[]) {
    const csvHeaders = ['ID', 'Subject', 'Created At', 'Priority', 'Status', 'Assigned To', 'Created By']
    const csvRows = tickets.map(ticket =>
      [
        ticket.id,
        ticket.subject,
        new Date(ticket.created_at).toLocaleString(),
        priorityMap[ticket.priority_id] || 'Unknown',
        statusMap[ticket.status_id] || 'Unknown',
        ticket.assigned_to?.name || 'Unassigned',
        ticket.created_by?.name || 'Unknown'
      ].join(',')
    )
    const csvString = [csvHeaders.join(','), ...csvRows].join('\n')

    const blob = new Blob([csvString], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = `assigned-tickets-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function getTimeLeft(target?: string | null) {
  if (!target) return null;

  const now = new Date();
  const due = new Date(target);
  const diffMs = due.getTime() - now.getTime();
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHrs / 24);

  if (diffMs <= 0) return "Past due";

  return diffDays >= 1
    ? `${diffDays} day${diffDays > 1 ? "s" : ""}`
    : `${diffHrs} hour${diffHrs !== 1 ? "s" : ""}`;
}

function getTimeAgo(createdAt?: string | null) {
  if (!createdAt) return null;

  const created = new Date(createdAt);
  const now = new Date();
  const diffMs = now.getTime() - created.getTime();
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHrs / 24);

  return diffDays >= 1
    ? `${diffDays} day${diffDays > 1 ? "s" : ""} ago`
    : `${diffHrs} hour${diffHrs !== 1 ? "s" : ""} ago`;
}


  function getSlaButtons(ticket: Ticket) {
  const now = new Date()
  const buttons: JSX.Element[] = []

  const responseDue = ticket.sla_response_due ? new Date(ticket.sla_response_due) : null
  const resolutionDue = ticket.sla_resolution_due ? new Date(ticket.sla_resolution_due) : null

  const responseBreached = responseDue && now > responseDue
  const resolutionBreached = resolutionDue && now > resolutionDue

  if (ticket.escalated && (responseBreached || resolutionBreached)) {
    buttons.push(
      <Button key="escalation-breached" variant="destructive" size="sm" className="text-[10px] px-2 py-1">
        Escalation Breached
      </Button>
    )
  } else {
    if (responseBreached) {
      buttons.push(
        <Button key="sla-response" variant="secondary" size="sm" className="text-[10px] px-2 py-1 bg-yellow-200 text-yellow-800 hover:bg-yellow-300">
          SLA Response Breached
        </Button>
      )
    }

    if (resolutionBreached) {
      buttons.push(
        <Button key="sla-resolution" variant="secondary" size="sm" className="text-[10px] px-2 py-1 bg-orange-200 text-orange-800 hover:bg-orange-300">
          SLA Resolution Breached
        </Button>
      )
    }

    if ((responseBreached || resolutionBreached) && !ticket.escalated) {
      buttons.push(
        <Button key="escalated" variant="secondary" size="sm" className="text-[10px] px-2 py-1 bg-red-100 text-red-700 hover:bg-red-200">
          Escalated
        </Button>
      )
    }
  }

  return buttons
}

  return (
    <div className="flex gap-6 p-6">
      <ScrollArea className="flex-1 h-[80vh] pr-2">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading assigned tickets...</p>
        ) : (
          <div className="space-y-2">
            {filteredTickets.map(ticket => (
              <Card
                key={ticket.id}
                className="shadow-sm cursor-pointer hover:bg-blue-50"
                onClick={() => router.push(`/assigned-tickets/${ticket.id}`)}
              >
                <CardContent className="p-4 flex justify-between items-start">
                  <div className="space-y-2 text-xs text-muted-foreground">
  <h3 className="font-medium text-sm text-black">
    #{ticket.id} {ticket.subject}
  </h3>

<div className="flex flex-wrap items-center gap-1">
  <span className="text-red-600 font-medium">
    {priorityMap[ticket.priority_id] || 'Unknown'}
  </span>
  <span className="text-gray-400">|</span>
  <span>{categoryMap[ticket.category_id] || 'Unknown'}</span>
  <span className="text-gray-400">|</span>
  <span>Created by {ticket.created_by?.name || 'Unknown'}</span>
  <span className="text-gray-400">|</span>
  <span>Created {getTimeAgo(ticket.created_at)}</span>
  <span className="text-gray-400">|</span>
  <span>Assigned to {ticket.assigned_to?.email || 'Unassigned'}</span>
</div>

{(ticket.sla_response_due || ticket.sla_resolution_due) && statusMap[ticket.status_id] !== 'Closed' && (
  <div className="flex flex-wrap items-center gap-1 mt-1">
    {ticket.sla_response_due && !ticket.first_response_at && !hasResponderCommented(ticket) && (
      <span className="text-yellow-800">
        Response Due In: {getTimeLeft(ticket.sla_response_due)}
      </span>
    )}

    {ticket.sla_resolution_due && !ticket.resolved_at && (
      <span className="text-red-800">
        Resolution Due In: {getTimeLeft(ticket.sla_resolution_due)}
      </span>
    )}
  </div>
)}



  <div className="flex flex-wrap gap-2">
    {getSlaButtons(ticket)}
  </div>
</div>

                  <div>
                    <span
                      className={`text-[10px] px-2 py-1 rounded font-medium
                        ${statusMap[ticket.status_id] === 'Open' ? 'bg-green-100 text-green-700' :
                        statusMap[ticket.status_id] === 'Resolved' ? 'bg-blue-100 text-blue-700' :
                        statusMap[ticket.status_id] === 'In Progress' ? 'bg-yellow-100 text-yellow-700' :
                        statusMap[ticket.status_id] === 'On-Hold' ? 'bg-gray-100 text-gray-700' :
                        'bg-red-100 text-red-700'}`}
                    >
                      {statusMap[ticket.status_id] || 'Unknown'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="w-72 space-y-4">
        <Button
          className="w-full bg-blue-600 text-white hover:bg-blue-700"
          onClick={() => exportToCSV(filteredTickets)}
          disabled={loading || filteredTickets.length === 0}
        >
          <Download className="mr-2 h-4 w-4" />
          Export Tickets
        </Button>

        <Input
          placeholder="Search Tickets"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All</SelectItem>
            {Object.entries(statusMap).map(([id, name]) => (
              <SelectItem key={id} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
