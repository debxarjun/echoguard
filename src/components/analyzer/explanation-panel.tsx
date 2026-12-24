"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { BrainCircuit } from "lucide-react";
import { Card } from "@/components/ui/card";

const colors = ["#f97316", "#fb7185", "#fbbf24", "#fb923c", "#ef4444", "#fdba74"];

export function ExplanationPanel({
  summary,
  breakdown,
}: {
  summary: string;
  breakdown: { name: string; value: number }[];
}) {
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex items-start gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-panel-border flex items-center justify-center shrink-0">
          <BrainCircuit className="h-5 w-5 text-orange-300" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">How the rules read this transcript</h3>
          <p className="text-sm text-muted mt-2 leading-relaxed">{summary}</p>
        </div>
      </div>

      <p className="text-sm font-medium text-muted mb-3">Rule families checked</p>
      <div className="h-[260px] -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={breakdown} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis
              dataKey="name"
              type="category"
              width={140}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              contentStyle={{ background: "var(--panel)", border: "1px solid var(--panel-border)", borderRadius: 12, fontSize: 12 }}
              formatter={(value) => [Number(value) === 100 ? "Matched" : "No match", "Rule result"]}
            />
            <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={16} animationDuration={900}>
              {breakdown.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

