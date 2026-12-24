"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BarChart3, Clock3, FileSearch, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clearAnalysisHistory, readAnalysisHistory, type SavedAnalysis } from "@/lib/analysis-history";

const riskOrder = ["Critical", "High", "Medium", "Low"] as const;
const riskColors: Record<(typeof riskOrder)[number], string> = {
  Critical: "bg-critical",
  High: "bg-high",
  Medium: "bg-medium",
  Low: "bg-low",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function DashboardPage() {
  const [history, setHistory] = useState<SavedAnalysis[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setHistory(readAnalysisHistory());
    setLoaded(true);
  }, []);

  const counts = useMemo(() => {
    const byRisk = riskOrder.map((name) => ({
      name,
      value: history.filter((item) => item.result.riskLevel === name).length,
    }));
    const signalCounts = new Map<string, number>();
    history.forEach((item) => item.result.indicators.forEach((indicator) => {
      signalCounts.set(indicator.name, (signalCounts.get(indicator.name) ?? 0) + 1);
    }));
    const topSignals = [...signalCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const average = history.length
      ? Math.round(history.reduce((sum, item) => sum + item.result.riskScore, 0) / history.length)
      : 0;
    const flaggedLines = history.reduce((sum, item) => sum + item.result.timeline.filter((line) => line.flagged).length, 0);
    return { byRisk, topSignals, average, flaggedLines };
  }, [history]);

  const clearHistory = () => {
    if (!window.confirm("Clear all EchoGuard reviews saved in this browser?")) return;
    clearAnalysisHistory();
    setHistory([]);
  };

  return (
    <div className="flex min-h-screen">
      <DashboardSidebar />
      <main className="flex-1 min-w-0 grid-bg">
        <header className="lg:hidden sticky top-0 z-30 border-b border-panel-border bg-background/90 backdrop-blur-xl">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <Link href="/" className="font-bold tracking-tight text-cyan-300">EchoGuard</Link>
            <nav aria-label="Dashboard navigation" className="flex items-center gap-3 text-xs text-muted">
              <Link href="/dashboard" className="hover:text-foreground">History</Link>
              <Link href="/analyze" className="hover:text-foreground">Analyze</Link>
            </nav>
          </div>
        </header>
        <div className="max-w-7xl mx-auto px-5 lg:px-8 py-9 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-cyan-300 mb-2">
                <FileSearch className="h-3.5 w-3.5" aria-hidden="true" /> Browser-only history
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Your conversation reviews</h1>
              <p className="text-sm text-muted mt-1">Only reviews you chose to save in this browser appear here. No shared demo totals.</p>
            </div>
            <div className="flex gap-2">
              {history.length > 0 && (
                <Button variant="outline" size="sm" onClick={clearHistory}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear history
                </Button>
              )}
              <Link href="/analyze">
                <Button size="sm">New review <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-7">
            {[
              { label: "Saved reviews", value: loaded ? history.length.toLocaleString() : "—", icon: FileSearch, tint: "text-cyan-300" },
              { label: "High / critical bands", value: loaded ? history.filter((item) => item.result.riskLevel === "High" || item.result.riskLevel === "Critical").length.toLocaleString() : "—", icon: ShieldAlert, tint: "text-high" },
              { label: "Average signal score", value: loaded && history.length ? counts.average + "/100" : "—", icon: ChartNoAxesColumnIncreasing, tint: "text-purple-300" },
              { label: "Flagged transcript lines", value: loaded ? counts.flaggedLines.toLocaleString() : "—", icon: ShieldCheck, tint: "text-medium" },
            ].map((stat) => (
              <Card key={stat.label} className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <stat.icon className={"h-4.5 w-4.5 " + stat.tint} aria-hidden="true" />
                  <span className="text-[10px] uppercase tracking-wider text-muted">Local</span>
                </div>
                <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
                <p className="text-xs text-muted mt-1">{stat.label}</p>
              </Card>
            ))}
          </div>

          {!loaded ? (
            <Card className="p-8 text-sm text-muted">Loading saved reviews…</Card>
          ) : history.length === 0 ? (
            <Card className="p-7 sm:p-10 text-center">
              <div className="h-12 w-12 rounded-2xl bg-cyan-400/10 text-cyan-300 grid place-items-center mx-auto mb-4">
                <Clock3 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold">Your local history is empty</h2>
              <p className="text-sm text-muted mt-2 max-w-lg mx-auto">
                Analyze a transcript to save a review on this device. Scripted examples are clearly labeled and do not count as real call data.
              </p>
              <Link href="/analyze" className="inline-flex mt-5">
                <Button>Try a scripted case <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Button>
              </Link>
            </Card>
          ) : (
            <>
              <div className="grid lg:grid-cols-2 gap-5 mb-7">
                <Card className="p-5 sm:p-6">
                  <h2 className="font-semibold">Signal-band distribution</h2>
                  <p className="text-xs text-muted mt-1 mb-5">Across reviews saved in this browser</p>
                  <div className="space-y-4">
                    {counts.byRisk.map((item) => {
                      const percent = history.length ? Math.round((item.value / history.length) * 100) : 0;
                      return (
                        <div key={item.name}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="text-muted">{item.name}</span>
                            <span className="tabular-nums">{item.value} <span className="text-muted">({percent}%)</span></span>
                          </div>
                          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                            <div className={"h-full rounded-full " + riskColors[item.name]} style={{ width: percent + "%" }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="p-5 sm:p-6" id="signals">
                  <h2 className="font-semibold">Most common matched signals</h2>
                  <p className="text-xs text-muted mt-1 mb-5">Counts are from your saved local reviews only</p>
                  {counts.topSignals.length ? (
                    <div className="space-y-3">
                      {counts.topSignals.map((item) => (
                        <div key={item.name} className="flex items-center justify-between gap-3 rounded-xl border border-panel-border bg-white/[0.02] px-3.5 py-3">
                          <span className="text-sm">{item.name}</span>
                          <Badge>{item.count} {item.count === 1 ? "review" : "reviews"}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted rounded-xl border border-dashed border-panel-border p-5">No configured patterns have been matched yet.</p>
                  )}
                </Card>
              </div>

              <Card className="overflow-hidden" id="recent">
                <div className="p-5 sm:p-6 border-b border-panel-border">
                  <h2 className="font-semibold">Recent reviews</h2>
                  <p className="text-xs text-muted mt-1">Saved locally; clear browser data or use Clear history to remove them.</p>
                </div>
                <div className="divide-y divide-[var(--panel-border)]">
                  {history.map((item) => (
                    <Link key={item.id} href={"/reports/" + item.id} className="flex flex-wrap items-center gap-3 sm:gap-5 px-5 sm:px-6 py-4 hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400">
                      <div className="flex-1 min-w-[180px]">
                        <p className="font-mono text-sm text-cyan-300">{item.id}</p>
                        <p className="text-xs text-muted mt-1">{formatDate(item.createdAt)}</p>
                      </div>
                      <span className="text-xs text-muted">{item.result.indicators.length} signal{item.result.indicators.length === 1 ? "" : "s"}</span>
                      <Badge severity={item.result.riskLevel}>{item.result.riskLevel} · {item.result.riskScore}</Badge>
                      <ArrowUpRight className="h-4 w-4 text-muted ml-auto" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

