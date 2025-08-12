"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useRef } from "react"
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, RefreshCw, ArrowUpDown, MessageCircle } from "lucide-react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperclip, faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

type TicketDetails = {
  id: number;
  subject: string;
  description: string;
  attachmentUrl: string;
  status: { name: string; id: number };
  priority: { name: string; id: number };
  category: { name: string };
  sub_category: { name: string };
  created_by: { name: string };
  assigned_to?: { name: string };
};

type Option = { id: number; name: string };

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
  const { id } = useParams();
  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [timeline, setTimeline] = useState<AuditLog[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [attachment, setAttachment] = useState<File | null>(null)

  const [statusId, setStatusId] = useState<number | undefined>();
  const [priorityId, setPriorityId] = useState<number | undefined>();

  const [statusOptions, setStatusOptions] = useState<Option[]>([]);
  const [priorityOptions, setPriorityOptions] = useState<Option[]>([]);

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
    getName: (id) => statusOptions.find((s) => s.id === id)?.name || `Status ID: ${id}`,
  },
  priority_id: {
    label: "Priority",
    getName: (id) => priorityOptions.find((p) => p.id === id)?.name || `Priority ID: ${id}`,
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
};

  useEffect(() => {
  const fetchOptions = async () => {
    try {
      const [statusRes, priorityRes] = await Promise.all([
        axios.get("/api/status", { withCredentials: true }),
        axios.get("/api/priority", { withCredentials: true }),
      ]);
      if (statusRes.data.success) setStatusOptions(statusRes.data.data);
      if (priorityRes.data.success) setPriorityOptions(priorityRes.data.data);
    } catch (err) {
      console.error("Error fetching options:", err);
    }
  };
  fetchOptions();
}, []);

  const fetchAll = async () => {
    try {
      const [ticketRes, commentRes] = await Promise.all([
        axios.get(`/api/my-tickets/${id}`, { withCredentials: true }),
        axios.get(`/api/my-tickets/${id}/comment`, { withCredentials: true }),
      ]);

      if (ticketRes.data.success) {
        const data = ticketRes.data.data.ticket;
        setTicket(data);
        setStatusId(data.status?.id);
        setPriorityId(data.priority?.id);
        setTimeline(ticketRes.data.data.ticket.logs || [])



      }

        if (commentRes.data.success) {
    const msgs = commentRes.data.data
      .filter((c: any) => {
        const attachmentName = c.attachment?.file_url?.split("/").pop();
        return (
          // Remove comments that are just the filename
          c.comment !== attachmentName &&
          // Remove auto-generated comment about attachment creation
          !c.comment?.startsWith("Attachment added during ticket creation:") &&
          // Remove backend fallback message
          c.comment !== "Attachment sent"
        );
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
      }));

    setChatMessages(msgs);
  }
} catch (err) {
  console.error("Error loading ticket:", err);
}
  };


useEffect(() => {
  if (!id) return;
  fetchAll();
}, [id]);



  const handleSendMessage = async () => {
  if (!message.trim() && !attachment) return
  setIsSending(true)
  try {
    const formData = new FormData()
    formData.append("comment", message || "Attachment sent");
    if (attachment) {
      formData.append("attachments", attachment)  // ✅ Correct field name
 // ✅ matches route.ts field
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
          attachmentUrl: json.data?.attachments?.[0]?.file_url || null, // ✅ handles multiple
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
  }
  finally {
    setIsSending(false)
  }
}



  const handleUpdate = async () => {
  if (!statusId || !priorityId || !id) {
    alert("Missing required data.");
    return;
  }

  try {
    const [statusRes, priorityRes] = await Promise.all([
      axios.post("/api/status", { id: Number(id), status_id: statusId }, { withCredentials: true }),
      axios.post("/api/priority", { id: Number(id), priority_id: priorityId }, { withCredentials: true }),
    ]);

    if (statusRes.data.success && priorityRes.data.success) {
      alert("Ticket updated successfully");
    } else {
      alert("Update failed");
    }
  } catch (err) {
    console.error("Update error:", err);
    alert("Error occurred while updating.");
  }
};


  if (!ticket) return <div className="p-6 text-gray-500">Loading ticket #{id}...</div>;

  return (
    <div className="fixed inset-0 flex flex-col bg-white">
      <div className="grid grid-cols-12 gap-4 p-4 bg-[#f1f6ff]">
        {/* Left Column */}
        <div className="col-span-3 border border-gray-300 rounded-md bg-white p-4 shadow-sm text-sm text-gray-800 space-y-3 mt-10">
         <div>
            <p><strong>Ticket ID:</strong> #{ticket.id}</p>
            <p><strong>Subject:</strong> {ticket.subject}</p>
            <p><strong>Description:</strong> {ticket.description}</p>
            {ticket.attachmentUrl && (
              <a
                href={ticket.attachmentUrl}
                className="text-blue-600 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                📎 View Attachment
              </a>
            )}
            <p><strong>Created By:</strong> {ticket.created_by?.name || "Unknown"}</p>
            <p><strong>Assigned To:</strong> {ticket.assigned_to?.name || "Unassigned"}</p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-gray-600">Status</label>
              <Select value={String(statusId)} onValueChange={(val) => setStatusId(parseInt(val))}>
                <SelectTrigger className="w-full bg-white border-gray-300 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((opt) => (
                    <SelectItem key={opt.id} value={String(opt.id)}>{opt.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-gray-600">Priority</label>
              <Select value={String(priorityId)} onValueChange={(val) => setPriorityId(parseInt(val))}>
                <SelectTrigger className="w-full bg-white border-gray-300 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorityOptions.map((opt) => (
                    <SelectItem key={opt.id} value={String(opt.id)}>{opt.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full text-sm bg-blue-600 text-white" onClick={handleUpdate}>Save Changes</Button>
            <div>
              <label className="text-gray-600">Category</label>
              <Input value={ticket.category?.name} disabled className="w-full border-gray-300 text-sm bg-gray-100" />
            </div>
            <div>
              <label className="text-gray-600">Sub Category</label>
              <Input value={ticket.sub_category?.name || ""} disabled className="w-full border-gray-300 text-sm bg-gray-100" />
            </div>
          </div>
        </div>

        {/* Chat */}
        <div className="col-span-5 border border-gray-300 rounded-md bg-white shadow-sm flex flex-col h-[calc(100vh-60px)] mt-10">

  {/* Header */}
  <div className="border-b border-gray-200 p-2 bg-[#e4ecfa] text-sm font-medium text-gray-700 flex justify-between items-center">
    Chat
    <Button variant="ghost" size="sm" className="text-gray-700" onClick={fetchAll}>
      ⟳
    </Button>
  </div>
          <div className="flex-1 p-4 space-y-3 overflow-y-auto">
            {chatMessages.length > 0 ? (
              chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.right ? "justify-end" : "justify-start"}`}>
                  <div className={`rounded-md px-4 py-2 max-w-xs text-sm shadow ${m.right ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-800"}`}>
                    <p className="font-medium text-xs mb-1">{m.sender}</p>
                    <p className="whitespace-pre-line">{m.msg}</p>
                    {m.attachmentUrl && (
                      <a
                        href={m.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block mt-2 text-xs underline text-black hover:text-blue-700 break-all"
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
        

        {/* Timeline */}
       {/* Timeline */}
<div className="col-span-4 border border-gray-300 rounded-md bg-white shadow-sm flex flex-col h-[calc(100vh-60px)] mt-10">
  <div className="p-4 overflow-y-auto flex-1">
    {timeline.length > 0 ? (
      timeline.map((log, i) => {
        const { action, performed_by, created_at, details } = log;

        // Skip redundant no-change updates
        if (details?.from && details?.to && String(details.from) === String(details.to)) {
          return null;
        }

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

              {/* Render details */}
              <div className="text-xs text-gray-600 mt-1 space-y-1">
                {Object.entries(details || {}).map(([key, value]) => {
  const config = fieldLabelMap[key] || { label: key.replace(/_/g, " ") };
  const label = config.label;

  // If it's an object with `from` and `to`, display change
  if (
    value &&
    typeof value === "object" &&
    "from" in value &&
    "to" in value
  ) {
    const fromLabel = config.getName?.(value.from) ?? value.from;
    const toLabel = config.getName?.(value.to) ?? value.to;
    return (
      <p key={key}>
        <span className="font-medium">{label}:</span> from <b>{fromLabel}</b> to <b>{toLabel}</b>
      </p>
    );
  }

  // If primitive
  const formatted = config.getName?.(value) ?? String(value);
  return (
    <p key={key}>
      <span className="font-medium">{label}:</span> {formatted}
    </p>
  );
})}

              </div>
            </div>
          </div>
        );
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