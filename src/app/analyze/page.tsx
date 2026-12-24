"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, BookOpen, Download, RotateCcw, Share2, ShieldCheck, Sparkles } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RiskMeter } from "@/components/risk-meter";
import { IndicatorList } from "@/components/analyzer/indicator-list";
import { ConversationTimeline } from "@/components/analyzer/conversation-timeline";
import { ExplanationPanel } from "@/components/analyzer/explanation-panel";
import { useToast } from "@/components/toast-provider";
import { analyzeTranscript, DEMO_TRANSCRIPT, TEST_SCENARIOS, type AnalysisResult } from "@/lib/mockEngine";
import { saveAnalysis } from "@/lib/analysis-history";

export default function AnalyzePage() {
  const [transcript, setTranscript] = useState(DEMO_TRANSCRIPT);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<string | null>("otp-impersonation");
  const [saveLocally, setSaveLocally] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const startNewReview = () => {
      setTranscript(DEMO_TRANSCRIPT);
      setSelectedScenario("otp-impersonation");
      setResult(null);
      setSavedId(null);
    };
    window.addEventListener("echoguard:new-review", startNewReview);
    return () => window.removeEventListener("echoguard:new-review", startNewReview);
  }, []);

  const loadScenario = (id: string) => {
    const scenario = TEST_SCENARIOS.find((item) => item.id === id);
    if (!scenario) return;
    setTranscript(scenario.transcript);
    setSelectedScenario(scenario.id);
    setResult(null);
    setSavedId(null);
  };

  const runAnalysis = () => {
    if (!transcript.trim()) {
      toast("Paste a transcript or load a scripted scenario first.", "warning");
      return;
    }
    const nextResult = analyzeTranscript(transcript.trim());
    const record = saveLocally ? saveAnalysis(transcript.trim(), nextResult) : null;
    setResult(nextResult);
    setSavedId(record?.id ?? null);
    toast("Local signal review is ready.", "success");
  };

  const reset = () => {
    setResult(null);
    setSavedId(null);
  };

  const exportReport = () => {
    if (!result) return;
    const payload = {
      product: "EchoGuard",
      prototypeNote: "Rule-based transcript review; not a fraud verdict.",
      id: savedId,
      createdAt: new Date().toISOString(),
      transcript,
      result,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (savedId || "echoguard-analysis") + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Analysis JSON downloaded.", "success");
  };

  const shareReport = async () => {
    if (!result) return;
    const message = [
      "EchoGuard transcript review",
      "Risk band: " + result.riskLevel + " (" + result.riskScore + "/100)",
      result.summary,
      "Signals: " + (result.indicators.map((item) => item.name).join(", ") || "None matched"),
      "Prototype note: wording signals only; not a fraud verdict.",
    ].join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: "EchoGuard transcript review", text: message });
        toast("Share sheet opened.", "success");
      } else {
        await navigator.clipboard.writeText(message);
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
        <div className="mx-auto max-w-6xl px-5 lg:px-8 py-12 sm:py-14">
          <div className="mb-9 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium text-orange-300 mb-4">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> LOCAL TRANSCRIPT REVIEW
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Review the signals in a conversation</h1>
            <p className="mt-3 text-muted max-w-2xl">
              A long fictional fraud call is ready to review as soon as you arrive. Choose another scripted fraud attempt or paste your own transcript.
            </p>
          </div>

          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div key="input" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card className="p-5 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-lg font-semibold">Start with a transcript</h2>
                      <p className="text-sm text-muted mt-1">Use lines such as “Caller: …” and “User: …” to separate speakers.</p>
                    </div>
                    <Badge>Runs in this browser</Badge>
                  </div>

                  <div className="mb-5">
                    <div className="flex items-center gap-2 mb-3">
                      <BookOpen className="h-4 w-4 text-orange-300" aria-hidden="true" />
                      <h3 className="text-sm font-semibold">Long scripted fraud calls</h3>
                    </div>
                    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
                      {TEST_SCENARIOS.map((scenario) => (
                        <button
                          key={scenario.id}
                          type="button"
                          onClick={() => loadScenario(scenario.id)}
                          aria-pressed={selectedScenario === scenario.id}
                          className={"rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 " +
                            (selectedScenario === scenario.id
                              ? "border-orange-400/50 bg-orange-400/10"
                              : "border-panel-border bg-white/[0.02] hover:bg-white/[0.05]")}
                        >
                          <span className="text-sm font-semibold block">{scenario.title}</span>
                          <span className="text-xs text-muted mt-1.5 block leading-relaxed">{scenario.description}</span>
                          <span className="text-[10px] uppercase tracking-wider text-orange-300 mt-3 block">{scenario.expected}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <label htmlFor="conversation-transcript" className="block text-sm font-semibold mb-2">Conversation transcript</label>
                  <textarea
                    id="conversation-transcript"
                    value={transcript}
                    onChange={(event) => {
                      setTranscript(event.target.value);
                      setSelectedScenario(null);
                    }}
                    placeholder={"Caller: Your bank account has been flagged. Please provide your OTP now.\nUser: I will call my bank using the number on my card."}
                    rows={11}
                    className="w-full rounded-2xl bg-white/[0.03] border border-panel-border p-4 text-sm leading-relaxed placeholder:text-muted/60 focus:outline-none focus:border-orange-400/50 resize-y font-mono"
                  />
                  <div className="flex items-center justify-between gap-3 mt-2 text-xs text-muted">
                    <span>Caller lines are checked. User and unlabeled lines stay visible for context without being scored.</span>
                    <span className="tabular-nums">{transcript.length.toLocaleString()} characters</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-6">
                    <Button onClick={runAnalysis} size="lg" disabled={!transcript.trim()}>
                      <Sparkles className="h-4 w-4" aria-hidden="true" /> Review transcript
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={() => {
                        setTranscript("");
                        setSelectedScenario(null);
                      }}
                      disabled={!transcript}
                    >
                      Clear text
                    </Button>
                  </div>
                  <label className="mt-5 flex items-start gap-3 rounded-xl border border-panel-border bg-white/[0.02] p-4 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveLocally}
                      onChange={(event) => setSaveLocally(event.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-orange-400"
                    />
                    <span>
                      <span className="font-medium block">Save this review in this browser</span>
                      <span className="text-xs text-muted mt-1 block">Off by default. Transcripts may contain personal details; use this only on a device you trust.</span>
                    </span>
                  </label>
                </Card>

                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-muted">
                  <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    This is a deterministic prototype, not a trained fraud detector. It only checks the transcript text; it cannot verify who called, hear tone, or prove a call is safe.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-7">
                <Card className="glow-border p-6 sm:p-9">
                  <div className="flex flex-col md:flex-row items-center gap-8 justify-between">
                    <div className="text-center md:text-left max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start mb-3">
                        <Badge severity={result.riskLevel}>{result.riskLevel} signal band</Badge>
                        {savedId && <span className="text-xs text-muted font-mono">{savedId}</span>}
                      </div>
                      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Review the evidence</h2>
                      <p className="text-sm text-muted mt-3 leading-relaxed">{result.summary}</p>
                      <div className="flex flex-wrap gap-3 mt-6 justify-center md:justify-start">
                        <Button variant="secondary" size="sm" onClick={reset}>
                          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Edit transcript
                        </Button>
                        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl border border-panel-border px-4 py-2 text-sm hover:bg-white/5">
                          Local history <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        {savedId && (
                          <Link href={"/reports/" + savedId} className="inline-flex items-center gap-2 rounded-xl border border-panel-border px-4 py-2 text-sm hover:bg-white/5">
                            Open saved report <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="text-center">
                      <RiskMeter score={result.riskScore} level={result.riskLevel} />
                      <p className="-mt-2 text-[11px] text-muted">Wording score · not a probability</p>
                    </div>
                  </div>
                  <div className="mt-7 flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
                    <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-xs text-muted leading-relaxed">
                      A low band means these configured phrases were not found. It does not authenticate the caller or guarantee the conversation is legitimate.
                    </p>
                  </div>
                </Card>

                <section aria-labelledby="signals-heading">
                  <h3 id="signals-heading" className="text-xl font-semibold mb-4">Signals and matched lines</h3>
                  <IndicatorList indicators={result.indicators} />
                </section>

                <section aria-labelledby="timeline-heading">
                  <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
                    <h3 id="timeline-heading" className="text-xl font-semibold">Transcript review</h3>
                    <p className="text-xs text-muted">Timeline positions are estimates from text length, not call timestamps.</p>
                  </div>
                  <Card className="p-3 sm:p-5">
                    <ConversationTimeline segments={result.timeline} />
                  </Card>
                </section>

                <ExplanationPanel summary={result.summary} breakdown={result.signalBreakdown} />

                <Card className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">Keep or share this review</h3>
                      <p className="text-xs text-muted mt-1">{savedId ? "Saved only in this browser. Sharing exports the summary text." : "Not saved. Download or share a summary if you want to keep it."}</p>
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
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
      <Footer />
    </>
  );
}

