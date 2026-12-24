// EchoGuard's transparent prototype engine. Rules surface wording for review;
// they do not establish that a conversation is genuine or fraudulent.

export type Severity = "Critical" | "High" | "Medium" | "Low";
export type Speaker = "Caller" | "User" | "Unlabeled";

export interface EvidenceLine {
  time: string;
  speaker: Speaker;
  text: string;
}

export interface Indicator {
  id: string;
  name: string;
  severity: Severity;
  score: number;
  explanation: string;
  icon: "urgency" | "credential" | "authority" | "verification" | "pattern" | "financial";
  evidence: EvidenceLine[];
}

export interface TimelineMatch {
  indicatorId: string;
  name: string;
  severity: Severity;
  reason: string;
}

export interface TimelineSegment {
  time: string;
  speaker: Speaker;
  text: string;
  flagged: boolean;
  indicatorId?: string;
  severity?: Severity;
  reason?: string;
  matches: TimelineMatch[];
}

export interface AnalysisResult {
  riskScore: number;
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  indicators: Indicator[];
  timeline: TimelineSegment[];
  signalBreakdown: { name: string; value: number }[];
  summary: string;
}

export interface TestScenario {
  id: string;
  title: string;
  description: string;
  expected: string;
  transcript: string;
}

interface Rule {
  id: string;
  name: string;
  icon: Indicator["icon"];
  keywords: RegExp;
  baseSeverity: Severity;
  explanation: string;
  weight: number;
}

const RULES: Rule[] = [
  {
    id: "urgency",
    name: "Urgency / Pressure",
    icon: "urgency",
    keywords: /(?:act|respond|pay|send|transfer|confirm|call|click|install).{0,36}(?:immediately|right away|now|today|urgent|time.?sensitive|within the next)|\b(?:urgent|time.?sensitive|act immediately|right away|do it now)\b/i,
    baseSeverity: "High",
    weight: 22,
    explanation: "The caller urges immediate action or creates a short deadline. Pressure can make it harder to verify a request calmly.",
  },
  {
    id: "credential",
    name: "Credential Request",
    icon: "credential",
    keywords: /(?:provide|share|send|give|read(?: out)?|tell me|enter|type|confirm|verify|need|ask(?:ing)? for|reply with|what(?:'s| is)).{0,48}(?:(?:the|your) )?(?:otp|one[- ]time (?:password|code)|pin|cvv|password|verification code|security code|login details)|(?:otp|one[- ]time (?:password|code)|pin|cvv|password|verification code|security code|login details).{0,40}(?:provide|share|send|give|read|tell|enter|type)/i,
    baseSeverity: "Critical",
    weight: 30,
    explanation: "The caller asks for an authentication secret such as an OTP, PIN, CVV, password, or verification code. Legitimate support should not need you to disclose these secrets.",
  },
  {
    id: "authority",
    name: "Authority Claim",
    icon: "authority",
    keywords: /(?:calling from|representing|on behalf of|i am (?:an? )?(?:officer|agent|representative)|this is .* (?:from|with)).{0,90}(?:bank|fraud prevention|security department|police|government|tax office|irs|customer support|support team|compliance)/i,
    baseSeverity: "High",
    weight: 18,
    explanation: "The caller claims a connection to a trusted institution. The claim is not verified by the transcript; independently contact the institution using a number you already trust.",
  },
  {
    id: "verification",
    name: "Unsafe Verification Step",
    icon: "verification",
    keywords: /(?:anydesk|teamviewer|remote access|share your screen|install (?:this|an) app|download (?:this|the) app|click (?:this|the) link|open this link|verify your account (?:on|at|through) (?:this|the|our) (?:site|link|app))/i,
    baseSeverity: "High",
    weight: 20,
    explanation: "The caller proposes a link, remote-access tool, screen sharing, or app installation as a verification step. Verify through an independently sourced official channel first.",
  },
  {
    id: "financial",
    name: "Payment or Transfer Pressure",
    icon: "financial",
    keywords: /(?:transfer(?:ring)?|wire|send|pay|gift card|make a payment).{0,55}(?:money|payment|funds|amount|account|rupees|₹|\$|\b\d[\d,]*\b)|(?:money|payment|funds|amount).{0,55}(?:transfer|wire|send|pay|gift card)/i,
    baseSeverity: "Critical",
    weight: 24,
    explanation: "The caller steers the conversation toward sending money or making a payment before the request has been independently verified.",
  },
  {
    id: "pattern",
    name: "Isolation or Secrecy",
    icon: "pattern",
    keywords: /(?:don't tell anyone|do not tell anyone|keep this (?:private|confidential|secret)|between us|don't hang up|do not hang up|stay on the line|don't contact (?:your|the) bank|do not contact (?:your|the) bank)/i,
    baseSeverity: "Medium",
    weight: 12,
    explanation: "The caller asks for secrecy or tries to keep you on the line, which can prevent an independent check.",
  },
];

const PROTECTIVE_LANGUAGE = /(?:never|do not|don't|should not|shouldn't|avoid).{0,70}(?:share|give|send|reveal|tell|provide|transfer|pay).{0,45}(?:otp|one[- ]time (?:password|code)|pin|cvv|password|verification code|security code|money|payment|funds)/i;

function severityToScore(severity: Severity) {
  return { Critical: 95, High: 78, Medium: 55, Low: 30 }[severity];
}

function scoreToRiskLevel(score: number): AnalysisResult["riskLevel"] {
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 35) return "Medium";
  return "Low";
}

function parseTranscript(raw: string): { speaker: Speaker; text: string }[] {
  const segments: { speaker: Speaker; text: string }[] = [];
  for (const originalLine of raw.split(/\r?\n/)) {
    const line = originalLine.trim();
    if (!line) continue;
    const match = line.match(/^(?:\[(?:\d{1,2}:)?\d{1,2}:\d{2}\]\s*)?(caller|user|agent|customer|representative|scammer|victim)\s*:\s*(.*)$/i);
    if (!match) {
      segments.push({ speaker: "Unlabeled", text: line });
      continue;
    }
    const role = match[1].toLowerCase();
    const speaker: Speaker = ["user", "customer", "victim"].includes(role) ? "User" : "Caller";
    if (match[2].trim()) segments.push({ speaker, text: match[2].trim() });
  }
  return segments.length ? segments : [{ speaker: "Unlabeled", text: raw.trim() }];
}

function secondsToStamp(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return minutes.toString().padStart(2, "0") + ":" + rest.toString().padStart(2, "0");
}

function ruleMatches(rule: Rule, speaker: Speaker, text: string) {
  if (speaker !== "Caller") return false;
  if ((rule.id === "credential" || rule.id === "financial") && PROTECTIVE_LANGUAGE.test(text)) return false;
  return rule.keywords.test(text);
}

export function analyzeTranscript(raw: string): AnalysisResult {
  const segments = parseTranscript(raw);
  const matchedIds = new Set<string>();
  let cursor = 4;

  const timeline: TimelineSegment[] = segments.map((segment) => {
    const matches = RULES
      .filter((rule) => ruleMatches(rule, segment.speaker, segment.text))
      .map((rule) => ({
        indicatorId: rule.id,
        name: rule.name,
        severity: rule.baseSeverity,
        reason: rule.explanation,
      }));

    matches.forEach((match) => matchedIds.add(match.indicatorId));
    const first = matches[0];
    const result: TimelineSegment = {
      time: secondsToStamp(cursor),
      speaker: segment.speaker,
      text: segment.text,
      flagged: matches.length > 0,
      matches,
      indicatorId: first?.indicatorId,
      severity: first?.severity,
      reason: first?.reason,
    };
    cursor += 9 + Math.floor(segment.text.length / 6);
    return result;
  });

  const matchedRules = RULES.filter((rule) => matchedIds.has(rule.id));
  const indicators: Indicator[] = matchedRules
    .map((rule) => ({
      id: rule.id,
      name: rule.name,
      severity: rule.baseSeverity,
      score: rule.weight,
      explanation: rule.explanation,
      icon: rule.icon,
      evidence: timeline
        .filter((segment) => segment.matches.some((match) => match.indicatorId === rule.id))
        .map(({ time, speaker, text }) => ({ time, speaker, text }))
        .slice(0, 4),
    }))
    .sort((a, b) => severityToScore(b.severity) - severityToScore(a.severity));

  const signalBreakdown = RULES.map((rule) => ({
    name: rule.name,
    value: matchedIds.has(rule.id) ? 100 : 0,
  }));

  if (matchedRules.length === 0) {
    return {
      riskScore: 8,
      riskLevel: "Low",
      indicators: [],
      timeline,
      signalBreakdown,
      summary: "No configured risk patterns were matched in caller-labeled lines. This does not prove the call is safe: the transcript can miss tone, context, or tactics that this prototype does not check.",
    };
  }

  const totalWeight = matchedRules.reduce((total, rule) => total + rule.weight, 0);
  const riskScore = Math.min(98, Math.round(28 + totalWeight * 1.4));
  const riskLevel = scoreToRiskLevel(riskScore);
  const flaggedLines = timeline.filter((segment) => segment.flagged).length;
  const signalNames = indicators.slice(0, 3).map((indicator) => indicator.name.toLowerCase());
  const summary = matchedRules.length + " configured signal " + (matchedRules.length === 1 ? "category was" : "categories were") +
    " found in " + flaggedLines + " of " + segments.filter((segment) => segment.speaker === "Caller").length +
    " caller lines: " + signalNames.join(", ") +
    (indicators.length > 3 ? ", and other patterns" : "") +
    ". These are wording signals for review, not a determination that the caller is fraudulent.";

  return { riskScore, riskLevel, indicators, timeline, signalBreakdown, summary };
}

export const DEMO_TRANSCRIPT =
  "Caller: Hello, this is calling from the Fraud Prevention Department at your bank.\n" +
  "Caller: Your account has been flagged for suspicious activity.\n" +
  "User: What happened? Is my money okay?\n" +
  "Caller: We detected an unauthorized transaction. You need to act immediately to secure your account.\n" +
  "Caller: Please don't hang up, this is time-sensitive.\n" +
  "User: Okay, what do I need to do?\n" +
  "Caller: We need to verify your identity. Please provide the one-time password sent to your phone.\n" +
  "User: I just got a code, should I share it?\n" +
  "Caller: Yes, please provide your OTP so we can secure your account right away.\n" +
  "Caller: This is confidential, please don't tell anyone about this call.\n" +
  "User: Alright, the code is on my screen.\n" +
  "Caller: Thank you. Now we also need to confirm your account by transferring a small amount to verify ownership.";

export const TEST_SCENARIOS: TestScenario[] = [
  {
    id: "otp-impersonation",
    title: "Bank impersonation + OTP",
    description: "An urgent caller claims to be bank staff and asks for a one-time code.",
    expected: "High-risk scripted case",
    transcript: DEMO_TRANSCRIPT,
  },
  {
    id: "routine-appointment",
    title: "Routine appointment reminder",
    description: "A low-pressure call with no secret, payment, or remote-access request.",
    expected: "Low-signal control",
    transcript: "Caller: Hello, I’m calling from Eastside Dental to confirm your appointment tomorrow at 2 p.m.\nUser: Thanks. Can I reschedule if I need to?\nCaller: Of course. You can call the number listed on the clinic’s website whenever you like.",
  },
  {
    id: "delivery-update",
    title: "Ordinary delivery update",
    description: "A delivery schedule mentions timing without asking for money or credentials.",
    expected: "Control: no risky action requested",
    transcript: "Caller: Your parcel is scheduled to arrive today. If nobody is home, we will try again tomorrow.\nUser: Should I pay anything or share a code?\nCaller: No. There is nothing to pay and no code to share.",
  },
  {
    id: "remote-access",
    title: "Remote-access request",
    description: "A caller claims to be bank security and asks the recipient to install a remote-control app.",
    expected: "High-risk scripted case",
    transcript: "Caller: This is calling from the bank security department. Install AnyDesk and share your screen so I can stop a transfer immediately.\nUser: Can I call the bank using the number on my card?\nCaller: No, stay on the line and keep this confidential.",
  },
];

