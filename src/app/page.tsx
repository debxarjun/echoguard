import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BarChart3,
  BrainCircuit,
  CircleHelp,
  FileSearch,
  Fingerprint,
  MessageSquareWarning,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  TextSearch,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ParticleGrid } from "@/components/particle-grid";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const facts = [
  { value: "6", label: "Visible wording rules" },
  { value: "4", label: "Scripted comparison cases" },
  { value: "Local", label: "Transcript processing" },
  { value: "No account", label: "Needed to try it" },
];

const steps = [
  {
    number: "01",
    icon: TextSearch,
    title: "Choose a transcript",
    description: "Paste caller and user lines, or load one of the scripted cases to explore the prototype.",
  },
  {
    number: "02",
    icon: ScanSearch,
    title: "Review caller wording",
    description: "Six transparent phrase rules look for pressure, secret requests, authority claims, and more.",
  },
  {
    number: "03",
    icon: FileSearch,
    title: "Inspect each match",
    description: "Open a signal to see the exact caller lines that triggered it and why they were surfaced.",
  },
  {
    number: "04",
    icon: ShieldCheck,
    title: "Decide how to verify",
    description: "Use the evidence as a prompt to independently check a request through a trusted channel.",
  },
];

const signals = [
  { icon: BrainCircuit, title: "Visible rules", description: "See the wording checks and the lines that matched them." },
  { icon: MessageSquareWarning, title: "Caller and user context", description: "User lines remain visible as context and are not scored as caller behavior." },
  { icon: Fingerprint, title: "Local by default", description: "Analysis runs in the browser. Saving history is optional and stays on this device." },
  { icon: BarChart3, title: "Your review history", description: "The dashboard summarizes analyses you chose to save in this browser." },
  { icon: AudioLines, title: "Transcript-first", description: "Paste text to review. Audio transcription and live call monitoring are not implemented." },
  { icon: CircleHelp, title: "Clear limitations", description: "A pattern match can be wrong or miss context; it is not a verdict about a caller." },
];

const examples = [
  ["Credential requests", "Requests for OTPs, PINs, CVVs, or passwords"],
  ["Pressure and urgency", "Calls to act now or meet a short deadline"],
  ["Unsafe verification", "Unexpected links, screen sharing, or remote-access apps"],
  ["Money and secrecy", "Transfer pressure or attempts to isolate the recipient"],
];

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <section id="product" className="relative overflow-hidden grid-bg">
          <div className="absolute inset-0 pointer-events-none">
            <ParticleGrid />
            <div className="absolute -top-44 left-1/2 -translate-x-1/2 h-[480px] w-[850px] bg-orange-500/10 blur-[130px] rounded-full" />
          </div>

          <div className="relative mx-auto max-w-7xl px-5 lg:px-8 pt-16 sm:pt-24 pb-16 sm:pb-20 grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium text-orange-300 mb-6">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                EXPLAINABLE CONVERSATION RISK PROTOTYPE
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
                Understand the words. <span className="text-gradient">Check the evidence.</span>
              </h1>
              <p className="mt-6 text-base sm:text-lg text-muted max-w-xl leading-relaxed">
                Paste a call transcript and inspect caller wording that may deserve a closer look. Every signal links back to the line that triggered it.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/analyze">
                  <Button size="lg" className="group">
                    Review a transcript
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button size="lg" variant="secondary">View local history</Button>
                </Link>
              </div>
              <p className="mt-4 text-xs text-muted">No account or API key. Reviews stay in this browser if you choose to save them.</p>
            </div>

            <Card className="glow-border p-5 sm:p-7 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/[0.08] via-transparent to-amber-500/[0.07] pointer-events-none" />
              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Scripted example</p>
                    <h2 className="font-semibold mt-1">A caller asks for a code</h2>
                  </div>
                  <span className="rounded-full border border-high/30 bg-high/10 text-high px-3 py-1 text-xs">Review wording</span>
                </div>
                <div className="rounded-2xl border border-panel-border bg-background/70 p-4 sm:p-5">
                  <p className="text-[11px] text-muted mb-2">CALLER · SCRIPTED SAMPLE</p>
                  <p className="text-sm sm:text-base leading-relaxed">
                    “Please provide the one-time password sent to your phone so we can secure your account.”
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-5 mb-2">
                  <MessageSquareWarning className="h-4 w-4 text-critical" aria-hidden="true" />
                  <span className="text-sm font-semibold">Credential request</span>
                  <span className="ml-auto text-xs text-critical">Critical signal</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Why it appears: the caller’s line asks for an authentication secret. A phrase match does not verify the caller or decide the call is fraudulent.
                </p>
              </div>
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 lg:px-8 pb-16">
          <p className="text-center text-xs text-muted mb-4">What this prototype actually includes</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {facts.map((fact) => (
              <Card key={fact.label} className="p-4 sm:p-5 text-center">
                <p className="text-lg sm:text-xl font-semibold text-gradient">{fact.value}</p>
                <p className="text-xs text-muted mt-1">{fact.label}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-5 lg:px-8 py-16 sm:py-20">
          <div className="max-w-2xl mx-auto text-center mb-10 sm:mb-14">
            <p className="text-xs uppercase tracking-[0.18em] text-orange-300 mb-3">A simple review flow</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">From transcript to evidence</h2>
            <p className="mt-3 text-muted">The current app reviews text locally. It does not listen to or transcribe calls.</p>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {steps.map((step) => (
              <Card key={step.number} className="p-5 sm:p-6 h-full">
                <div className="flex items-center justify-between mb-5">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-panel-border grid place-items-center">
                    <step.icon className="h-5 w-5 text-orange-300" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs text-muted">{step.number}</span>
                </div>
                <h3 className="font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{step.description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-5 lg:px-8 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs uppercase tracking-[0.18em] text-orange-300 mb-3">Designed for inspection</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Useful signals, with their limits visible</h2>
            <p className="mt-3 text-muted">EchoGuard helps you inspect wording. It cannot authenticate a caller or prove a conversation safe.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {signals.map((signal) => (
              <Card key={signal.title} className="p-5 sm:p-6 h-full">
                <signal.icon className="h-5 w-5 text-orange-300 mb-4" aria-hidden="true" />
                <h3 className="font-semibold mb-2">{signal.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{signal.description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 lg:px-8 py-16 sm:py-20">
          <Card className="p-6 sm:p-9">
            <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-8 items-start">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-orange-300 mb-3">What the rules check</p>
                <h2 className="text-2xl sm:text-3xl font-bold">Six visible signal groups</h2>
                <p className="text-sm text-muted mt-3 leading-relaxed">
                  Every scripted example is a fictional fraud attempt with a long back-and-forth. Rule matches are deterministic and intended for prototype evaluation.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {examples.map(([title, description]) => (
                  <div key={title} className="rounded-2xl border border-panel-border bg-white/[0.02] p-4">
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">{description}</p>
                  </div>
                ))}
                <div className="rounded-2xl border border-panel-border bg-white/[0.02] p-4">
                  <h3 className="text-sm font-semibold">Trusted authority claims</h3>
                  <p className="text-xs text-muted mt-1.5 leading-relaxed">Claims to represent a bank, agency, or support team.</p>
                </div>
                <div className="rounded-2xl border border-panel-border bg-white/[0.02] p-4">
                  <h3 className="text-sm font-semibold">Independent verification</h3>
                  <p className="text-xs text-muted mt-1.5 leading-relaxed">Matched requests should be checked through a number or channel you already trust.</p>
                </div>
              </div>
            </div>
          </Card>
        </section>

        <section id="about" className="mx-auto max-w-7xl px-5 lg:px-8 py-16 sm:py-20">
          <Card className="border-amber-400/20 bg-amber-400/[0.035] p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <ShieldCheck className="h-5 w-5 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-semibold">Prototype limits and privacy</h2>
                <p className="text-sm text-muted mt-2 leading-relaxed">
                  This prototype uses phrase rules, not a trained fraud model. It only reviews transcript text; audio transcription and live call monitoring are not implemented. A low signal band is not proof that a call is safe. Analysis runs in your browser, and saving a report is optional.
                </p>
              </div>
            </div>
          </Card>
        </section>

        <section className="mx-auto max-w-7xl px-5 lg:px-8 pb-20">
          <Card className="glow-border p-8 sm:p-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold">Try a long fraud script or review your own text</h2>
            <p className="text-sm text-muted max-w-xl mx-auto mt-3 mb-6">
              All four sample calls are fictional fraud scenarios. The report shows which caller lines match the visible wording rules.
            </p>
            <Link href="/analyze">
              <Button size="lg">Open transcript review <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
            </Link>
          </Card>
        </section>
      </main>
      <Footer />
    </>
  );
}

