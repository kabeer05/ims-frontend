"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ScrollArea } from "@/components/ui/scroll-area";

type Ticket = {
  status?: { name: string };
  priority?: { name: string };
};

export default function ResolverDashboard() {
  const [chartData, setChartData] = useState<any[]>([]);
  const [ticketCounts, setTicketCounts] = useState<Record<string, Record<string, number>>>({});
  const [statuses, setStatuses] = useState<string[]>([]);
  const [priorities, setPriorities] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await axios.get("/api/assigned-tickets");
        const tickets: Ticket[] = data.data || [];

        const statusSet = new Set<string>();
        const prioritySet = new Set<string>();
        const counts: Record<string, Record<string, number>> = {};

        for (const ticket of tickets) {
          const status = ticket.status?.name;
          const priority = ticket.priority?.name;
          if (!status || !priority) continue;

          statusSet.add(status);
          prioritySet.add(priority);
          counts[status] ??= {};
          counts[status][priority] = (counts[status][priority] || 0) + 1;
        }

        const statusList = Array.from(statusSet);
        const priorityList = Array.from(prioritySet);

        setStatuses(statusList);
        setPriorities(priorityList);
        setTicketCounts(counts);

        const transformed = statusList.map((status) => {
          const row: any = { status };
          priorityList.forEach((p) => {
            row[p] = counts[status]?.[p] || 0;
          });
          return row;
        });

        setChartData(transformed);
      } catch (err) {
        console.error("Failed to fetch ticket data:", err);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-semibold text-center text-celtic-blue">
        Analytics
      </h1>

      {statuses.length === 0 ? (
        <p className="text-center text-gray-500 text-sm">
          No tickets found or loading...
        </p>
      ) : (
        <div className="flex flex-col md:flex-row gap-4">
          {/* Chart Section */}
          <Card className="md:w-2/4 w-full">
            <CardHeader className="py-1 px-3">
              <CardTitle className="text-sm text-blue-700">Tickets Overview</CardTitle>
            </CardHeader>
            <CardContent className="p-1">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <XAxis dataKey="status" fontSize={10} />
                  <YAxis allowDecimals={false} fontSize={10} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  {priorities.map((p) => (
                    <Bar key={p} dataKey={p} fill={getColor(p)} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Scrollable Summary Grid */}
          <Card className="md:w-1/2 w-full">
            <CardHeader className="py-1 px-3">
              <CardTitle className="text-sm text-blue-700">Status Details</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[300px] px-2">
                <div className="space-y-2">
                  {statuses.map((status) => (
                    <Card key={status} className="p-1">
                      <CardHeader className="py-1 px-3">
                        <CardTitle className="text-sm text-blue-700">{status}</CardTitle>
                      </CardHeader>
                      <CardContent className="grid grid-cols-2 gap-1 p-1">
                        {priorities.map((priority) => (
                          <div
                            key={priority}
                            className="flex justify-between items-center px-2 py-1 bg-gray-50 rounded shadow-sm text-xs"
                          >
                            <span>{priority}</span>
                            <span className="font-semibold">
                              {ticketCounts[status]?.[priority] || 0}
                            </span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function getColor(priority: string): string {
  switch (priority.toLowerCase()) {
    case "high":
      return "#EF4444";
    case "medium":
      return "#F59E0B";
    case "low":
      return "#10B981";
    case "test":
      return "#3B82F6";
    default:
      return "#6B7280";
  }
}
