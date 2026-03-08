import { Eye, Share2, MessageCircle, Users, UserCheck, Send } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";

interface EventAnalyticsProps {
  eventId: string;
  isExclusive?: boolean;
}

const weeklyData = [
  { day: "Mon", views: 12 },
  { day: "Tue", views: 28 },
  { day: "Wed", views: 19 },
  { day: "Thu", views: 35 },
  { day: "Fri", views: 42 },
  { day: "Sat", views: 55 },
  { day: "Sun", views: 38 },
];

const ageData = [
  { name: "18-24", value: 35, fill: "hsl(var(--primary))" },
  { name: "25-34", value: 40, fill: "hsl(var(--accent))" },
  { name: "35-44", value: 15, fill: "hsl(var(--muted-foreground))" },
  { name: "45+", value: 10, fill: "hsl(var(--secondary))" },
];

const chartConfig: ChartConfig = {
  views: { label: "Views", color: "hsl(var(--primary))" },
};

const EventAnalytics = ({ eventId, isExclusive }: EventAnalyticsProps) => {
  const navigate = useNavigate();

  const stats = [
    { icon: Eye, label: "Views", value: 229 },
    { icon: Share2, label: "Reposts", value: 14 },
    { icon: MessageCircle, label: "Comments", value: 8 },
    { icon: Users, label: "Attending", value: 42 },
    { icon: UserCheck, label: "Purpose", value: 67 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="mt-1 overflow-hidden rounded-xl bg-card p-4 shadow-sm"
    >
      <p className="mb-3 text-xs font-semibold text-foreground">Event Analytics</p>

      {/* Quick stats */}
      <div className="grid grid-cols-5 gap-1.5 mb-4">
        {stats.map((stat) => (
          <div key={stat.label} className="text-center">
            <stat.icon className="mx-auto mb-1 h-3.5 w-3.5 text-primary" />
            <p className="text-sm font-bold text-foreground">{stat.value}</p>
            <p className="text-[8px] text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Weekly views chart */}
      <div className="mb-4">
        <p className="mb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Weekly Views
        </p>
        <ChartContainer config={chartConfig} className="h-[120px] w-full">
          <BarChart data={weeklyData}>
            <XAxis dataKey="day" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 9 }} tickLine={false} axisLine={false} width={24} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="views" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </div>

      {/* Age demographics */}
      <div className="mb-4">
        <p className="mb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Audience Age
        </p>
        <div className="flex items-center gap-4">
          <ChartContainer config={chartConfig} className="h-[80px] w-[80px]">
            <PieChart>
              <Pie data={ageData} dataKey="value" cx="50%" cy="50%" innerRadius={20} outerRadius={35}>
                {ageData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="flex-1 grid grid-cols-2 gap-1">
            {ageData.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: d.fill }} />
                <span className="text-[9px] text-muted-foreground">{d.name}: {d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Invite management for exclusive events */}
      {isExclusive && (
        <div className="mb-4 rounded-lg bg-muted/50 p-3">
          <p className="mb-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Invites
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Send className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs text-foreground">12 sent · 8 accepted · 2 pending</span>
            </div>
            <button className="rounded-md bg-primary px-3 py-1 text-[10px] font-medium text-primary-foreground">
              Send Invite
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => navigate(`/event/${eventId}`)}
        className="w-full rounded-lg bg-muted py-2 text-xs font-medium text-muted-foreground"
      >
        View Full Details
      </button>
    </motion.div>
  );
};

export default EventAnalytics;
