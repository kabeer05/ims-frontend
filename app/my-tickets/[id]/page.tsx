'use client'

import { useEffect, useState } from "react"
import { useRef } from "react"
import { useParams } from "next/navigation"
import { Input } from "@/components/ui/input"
import { FileText, RefreshCw, ArrowUpDown, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperclip, faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select"


type TicketDetails = {
  id: number
  subject: string
  description: string
  attachmentUrl: string
  status: { name: string }
  priority: { name: string }
  category: { name: string }
  sub_category: { name: string }
  created_by: { name: string }
  assigned_to?: { name: string }
}

type ChatMessage = {
  sender: string;
  msg: string;
  time: string;
  right?: boolean;
  attachmentUrl?: string;
  attachmentName?: string;
};

type AuditLog = {
  id: string;
  action: string;
  details: Record<string, any>;
  performed_by: { name: string };
  created_at: string;
};



  export default function TicketDetailScreen() {
  const { id } = useParams()
  const [ticket, setTicket] = useState<TicketDetails | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [message, setMessage] = useState("")
  const [timeline, setTimeline] = useState<AuditLog[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [attachment, setAttachment] = useState<File | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const [isSending, setIsSending] = useState(false)



  
 const fieldLabelMap: Record<
    string,
    { label: string; getName?: (val: any) => string }
  > = {
    subject: { label: "Subject" },
    description: { label: "Description" },
    status_id: {
      label: "Status",
      getName: () => ticket?.status?.name || "Unknown",
    },
    priority_id: {
      label: "Priority",
      getName: () => ticket?.priority?.name || "Unknown",
    },
    category_id: {
      label: "Category",
      getName: () => ticket?.category?.name || "Unknown",
    },
    sub_category_id: {
      label: "Sub-Category",
      getName: () => ticket?.sub_category?.name || "Unknown",
    },
    created_by_id: {
      label: "Created By",
      getName: () => ticket?.created_by?.name || "Unknown",
    },
    assigned_to_id: {
      label: "Assigned To",
      getName: () => ticket?.assigned_to?.name || "Unknown",
    },
  }

  const fetchAll = async () => {
    try {
      const [ticketRes, commentRes] = await Promise.all([
        fetch(`/api/my-tickets/${id}`, { credentials: "include" }),
        fetch(`/api/my-tickets/${id}/comment`, { credentials: "include" }),
      ])
      const ticketJson = await ticketRes.json()
      const commentJson = await commentRes.json()

      if (ticketJson.success) {
        setTicket(ticketJson.data.ticket)
        setTimeline(ticketJson.data.ticket.logs || [])


      }

      if (commentJson.success) {
  const msgs = commentJson.data
  .filter((c: any) => {
    const attachmentName = c.attachment?.file_url?.split("/").pop()
    return (
      // Remove comments that are just the filename
      c.comment !== attachmentName &&
      // Remove auto-generated comment about attachment creation
      !c.comment?.startsWith("Attachment added during ticket creation:") &&
      // Remove backend fallback message
      c.comment !== "Attachment sent"
    )
  })

    .map((c: any) => ({
      sender: c.commenter?.is_self ? "You" : c.commenter?.name || "Unknown",
      msg: c.comment,
      time: new Date(c.created_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      right: c.commenter?.is_self === true,
      attachmentUrl: c.attachment?.file_url || null,
      attachmentName: c.attachment?.file_url?.split("/").pop() || "Download",
    }))
  setChatMessages(msgs)
}


    } catch (err) {
      console.error("Error fetching ticket/comments:", err)
    }
  }

  useEffect(() => {
    if (!id) return
    fetchAll()
  }, [id])


  const handleSendMessage = async () => {
  if (!message.trim() && !attachment) return

  setIsSending(true)
  try {
    const formData = new FormData()
    formData.append("comment", message || "Attachment sent")
    if (attachment) {
      formData.append("attachments", attachment)
    }

    const res = await fetch(`/api/my-tickets/${id}/comment`, {
      method: "POST",
      credentials: "include",
      body: formData,
    })

    const json = await res.json()
    if (json.success) {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "You",
          msg: message,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          right: true,
          attachmentUrl: json.data?.attachments?.[0]?.file_url || null,
          attachmentName: json.data?.attachments?.[0]?.file_url?.split("/").pop() || "Download",
        },
      ])
      setMessage("")
      setAttachment(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
      await fetchAll()
    } else {
      console.error("Failed to post comment:", json.message)
    }
  } catch (err) {
    console.error("Error sending message:", err)
  } finally {
    setIsSending(false)
  }
}



  if (!ticket) return <div className="p-6 text-gray-500">Loading ticket #{id}...</div>

  return (
    <div className="fixed inset-0 flex flex-col bg-white">
      <div className="grid grid-cols-12 gap-4 p-4 bg-[#f1f6ff]">
        {/* Left Column */}
        <div className="col-span-3 border border-gray-300 rounded-md bg-white p-4 shadow-sm text-sm text-gray-800 space-y-3 mt-10">
          <div>
            {ticket.attachmentUrl && (
              <a
                href={ticket.attachmentUrl}
                className="text-blue-600 hover:underline block mb-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                📎 View Attachment
              </a>
            )}
            <p><strong>Ticket ID:</strong> #{ticket.id}</p>
            <p><strong>Subject:</strong> {ticket.subject}</p>
            <p><strong>Description:</strong> {ticket.description}</p>
            <p><strong>Created By:</strong> {ticket.created_by?.name || "Unknown"}</p>
            <p><strong>Assigned To:</strong> {ticket.assigned_to?.name || "Unassigned"}</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-gray-600">Status</label>
              <Select defaultValue={ticket.status?.name} disabled>
                <SelectTrigger className="w-full bg-white border-gray-300 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ticket.status?.name}>{ticket.status?.name}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-gray-600">Priority</label>
              <Select defaultValue={ticket.priority?.name} disabled>
                <SelectTrigger className="w-full bg-white border-gray-300 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ticket.priority?.name}>{ticket.priority?.name}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-gray-600">Category</label>
              <Select defaultValue={ticket.category?.name} disabled>
                <SelectTrigger className="w-full bg-white border-gray-300 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ticket.category?.name}>{ticket.category?.name}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-gray-600">Sub Category</label>
              <Input value={ticket.sub_category?.name || ""} disabled className="w-full border-gray-300 text-sm bg-gray-100" />
            </div>
          </div>
        </div>

        {/* Middle Column - Chat */}
<div className="col-span-5 border border-gray-300 rounded-md bg-white shadow-sm flex flex-col h-[calc(100vh-60px)] mt-10">

  {/* Header */}
  <div className="border-b border-gray-200 p-2 bg-[#e4ecfa] text-sm font-medium text-gray-700 flex justify-between items-center">
    Chat
    <Button variant="ghost" size="sm" className="text-gray-700" onClick={fetchAll}>
      ⟳
    </Button>
  </div>

  {/* Scrollable Chat Area */}
  <div className="flex-1 p-4 space-y-3 overflow-y-auto">
    {chatMessages.length > 0 ? (
      chatMessages.map((m, i) => (
        <div key={i} className={`flex ${m.right ? "justify-end" : "justify-start"}`}>
          <div className={`rounded-md px-4 py-2 max-w-xs text-sm shadow ${m.right ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-800"}`}>
            <p className="font-medium text-xs mb-1">{m.sender}</p>
            <p>{m.msg}</p>
            {m.attachmentUrl && (
              <a
                href={m.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs underline mt-1 block"
              >
                📎 {m.attachmentName}
              </a>
            )}
            <p className="text-[10px] mt-1 opacity-70">{m.time}</p>
          </div>
        </div>
      ))
    ) : (
      <p className="text-sm text-gray-500">No messages yet</p>
    )}
    <div ref={chatEndRef} />
  </div>

  {/* Message Input */}
  <div className="border-t border-gray-200 p-3 bg-[#e4ecfa]">
  <div className="flex items-center gap-2">
    {/* Attach Button */}
    <Button
      type="button"
      variant="ghost"
      className="p-2"
      onClick={() => fileInputRef.current?.click()}
    >
      <FontAwesomeIcon icon={faPaperclip} className="text-gray-700" />
    </Button>

    {/* Hidden File Input */}
    <input
      type="file"
      ref={fileInputRef}
      onChange={(e) => setAttachment(e.target.files?.[0] || null)}
      className="hidden"
    />

    {/* Text Input */}
    <Input
  value={message}
  onChange={(e) => setMessage(e.target.value)}
  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
  placeholder={isSending ? "Sending..." : "Type your message..."}
  disabled={isSending}
  className="flex-1 border-gray-300 text-sm"
/>

<Button
  className="bg-blue-600 text-white p-2"
  onClick={handleSendMessage}
  disabled={isSending}
>
  {isSending ? (
    <span className="animate-pulse text-xs px-2">Sending...</span>
  ) : (
    <FontAwesomeIcon icon={faPaperPlane} className="text-white" />
  )}
</Button>

  </div>

  {/* Show file name if selected */}
  {attachment && (
    <p className="text-xs text-gray-500 mt-2">📎 {attachment.name}</p>
  )}
</div>

</div>


        {/* Right Column - Timeline */}
         <div className="col-span-4 border border-gray-300 rounded-md bg-white shadow-sm flex flex-col h-[calc(100vh-60px)] mt-10">
  <div className="p-4 overflow-y-auto flex-1">
            {timeline.length > 0 ? (
              timeline.map((log, i) => {
                const { action, performed_by, created_at, details } = log
                if (details?.from && details?.to && String(details.from) === String(details.to)) return null

                return (
                  <div key={i} className="flex items-start gap-3 text-sm text-gray-800 border-b pb-2">
                    <span className="mt-1">
                      {action === "Ticket Created" ? (
                        <FileText className="w-4 h-4 text-blue-600" />
                      ) : action.includes("Status") ? (
                        <RefreshCw className="w-4 h-4 text-yellow-600" />
                      ) : action.includes("Priority") ? (
                        <ArrowUpDown className="w-4 h-4 text-red-600" />
                      ) : (
                        <MessageCircle className="w-4 h-4 text-gray-500" />
                      )}
                    </span>
                    <div>
                      <p className="font-medium">{action}</p>
                      <p className="text-xs text-gray-600">
                        By <strong>{performed_by?.name || "Unknown"}</strong> on{" "}
                        {new Date(created_at).toLocaleString()}
                      </p>
                      <div className="text-xs text-gray-600 mt-1 space-y-1">
                        {Object.entries(details || {}).map(([key, value]) => {
                          const config = fieldLabelMap[key] || { label: key.replace(/_/g, " ") }
                          const label = config.label

                          if (
                            value &&
                            typeof value === "object" &&
                            "from" in value &&
                            "to" in value
                          ) {
                            const fromLabel = config.getName?.(value.from) ?? value.from
                            const toLabel = config.getName?.(value.to) ?? value.to
                            return (
                              <p key={key}>
                                <span className="font-medium">{label}:</span> from <b>{fromLabel}</b> to <b>{toLabel}</b>
                              </p>
                            )
                          }

                          const formatted = config.getName?.(value) ?? String(value)
                          return (
                            <p key={key}>
                              <span className="font-medium">{label}:</span> {formatted}
                            </p>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                )
              })
            ) : (
              <p className="text-sm text-gray-500">No timeline events</p>
            )}
        </div>
      </div>
    </div>
    </div>
  )
}