"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Download, Share2, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RiskMeter } from "@/components/risk-meter";
import { IndicatorList } from "@/components/analyzer/indicator-list";
import { ConversationTimeline } from "@/components/analyzer/conversation-timeline";
import { ExplanationPanel } from "@/components/analyzer/explanation-panel";
import { useToast } from "@/components/toast-provider";
import { getSavedAnalysis, type SavedAnalysis } from "@/lib/analysis-history";

const recommendedActions = [
  "Do not share one-time codes, PINs, CVVs, or passwords with a caller.",
  "End the call if you feel pressured, then verify through a contact method you already trust.",
  "Do not install remote-access apps or open unexpected links at a caller’s request.",
  "If money or account access may be at risk, contact the institution using its official number.",
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" }).format(date);
}

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { toast } = useToast();
  const [record, setRecord] = useState<SavedAnalysis | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setRecord(getSavedAnalysis(id));
    setLoaded(true);
  }, [id]);

  const exportReport = () => {
    if (!record) return;
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = record.id + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Report JSON downloaded.", "success");
  };

  const shareReport = async () => {
    if (!record) return;
    const summary = [
      "EchoGuard transcript review",
      "Risk band: " + record.result.riskLevel + " (" + record.result.riskScore + "/100)",
      record.result.summary,
      "Signals: " + (record.result.indicators.map((item) => item.name).join(", ") || "None matched"),
      "This local prototype is not a fraud verdict.",
    ].join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: "EchoGuard transcript review", text: summary });
        toast("Share sheet opened.", "success");
      } else {
        await navigator.clipboard.writeText(summary);
        toast("Review summary copied.", "success");
      }
    } catch {
      toast("Sharing was cancelled or unavailable.", "info");
    }
  };

  return (
    <>
      <Navbar />
      <main className="flex-1 grid-bg">
        <div className="mx-auto max-w-5xl px-5 lg:px-8 py-10 sm:py-12">
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground mb-6">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to local history
          </Link>

          {!loaded ? (
            <Card className="p-8 text-sm text-muted">Loading this browser’s saved report…</Card>
          ) : !record ? (
            <Card className="p-7 sm:p-10 max-w-2xl">
              <h1 className="text-2xl font-bold">This report is not saved in this browser</h1>
              <p className="text-sm text-muted mt-3 leading-relaxed">
                EchoGuard stores opted-in reviews locally on the device and browser that created them. Open that device’s local history or run another transcript review here.
              </p>
              <Link href="/analyze" className="inline-flex mt-6">
                <Button>Analyze a transcript</Button>
              </Link>
            </Card>
          ) : (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-7">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-orange-300 mb-2">Local transcript report</p>
                  <h1 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight">{record.id}</h1>
                  <p className="text-sm text-muted mt-1">Saved {formatDate(record.createdAt)} · stored in this browser</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={exportReport}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download JSON
                  </Button>
                  <Button variant="outline" size="sm" onClick={shareReport}>
                    <Share2 className="h-4 w-4" aria-hidden="true" /> Share summary
                  </Button>
                </div>
              </div>

              <Card className="glow-border p-6 sm:p-9">
                <div className="flex flex-col sm:flex-row items-center gap-7 justify-between">
                  <div className="text-center sm:text-left">
                    <p className="text-xs text-muted mb-2">Signal band · not a caller verdict</p>
                    <Badge severity={record.result.riskLevel}>{record.result.riskLevel} · {record.result.riskScore}/100</Badge>
                    <p className="text-sm text-muted mt-4 max-w-xl leading-relaxed">{record.result.summary}</p>
                  </div>
                  <div className="text-center">
                    <RiskMeter score={record.result.riskScore} level={record.result.riskLevel} />
                    <p className="-mt-2 text-[11px] text-muted">Wording score · not a probability</p>
                  </div>
                </div>
                <div className="mt-7 flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
                  <ShieldAlert className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs text-muted leading-relaxed">
                    Rule-based prototype results can miss context and can flag benign wording. Independently verify suspicious requests.
                  </p>
                </div>
              </Card>

              <section>
                <h2 className="text-xl font-semibold mb-4">Matched signal evidence</h2>
                <IndicatorList indicators={record.result.indicators} />
              </section>

              <section>
                <h2 className="text-xl font-semibold mb-2">Transcript review</h2>
                <p className="text-xs text-muted mb-3">Speaker labels are parsed from supplied text. Timeline positions are estimates, not audio timestamps.</p>
                <Card className="p-3 sm:p-5"><ConversationTimeline segments={record.result.timeline} /></Card>
              </section>

              <ExplanationPanel summary={record.result.summary} breakdown={record.result.signalBreakdown} />

              <Card className="p-5 sm:p-7">
                <h2 className="text-lg font-semibold mb-4">If a caller pressures you</h2>
                <ul className="space-y-3">
                  {recommendedActions.map((action) => (
                    <li key={action} className="flex items-start gap-3 text-sm text-muted">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-orange-300 shrink-0" />
                      {action}
                    </li>
                  ))}
                </ul>
              </Card>
            </motion.div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

