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
  const occurrenceCounts = new Map<string, number>();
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

    matches.forEach((match) => {
      matchedIds.add(match.indicatorId);
      occurrenceCounts.set(match.indicatorId, (occurrenceCounts.get(match.indicatorId) ?? 0) + 1);
    });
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

  // Combine independent signal families smoothly. Repeated caller lines add
  // weight, but each repeat contributes less so long scripts do not hit a
  // ceiling just because they repeat one tactic. This is a wording score,
  // not a probability that the call is fraudulent.
  const signalPressure = matchedRules.reduce((total, rule) => {
    const occurrences = occurrenceCounts.get(rule.id) ?? 0;
    const repeatFactor = 1 + Math.min(Math.max(occurrences - 1, 0), 5) * 0.12;
    return total + rule.weight * repeatFactor;
  }, 0);
  const riskScore = matchedRules.length
    ? Math.min(94, Math.round(8 + 87 * (1 - Math.exp(-signalPressure / 48))))
    : 8;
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

type ScriptedExchange = [caller: string, user: string];

function makeTranscript(exchanges: ScriptedExchange[]) {
  return exchanges.flatMap(([caller, user]) => [`Caller: ${caller}`, `User: ${user}`]).join("\n");
}

export const DEMO_TRANSCRIPT = makeTranscript([
  ["Hello, this is Arjun from your bank's fraud prevention team about a card payment you may not recognize.", "I did see a message, but I am not sure it is genuine. What payment are you calling about?"],
  ["A purchase was attempted overseas, and I need you to stay on this line while I check the account activity.", "I would prefer to call the number printed on my card and ask the bank directly."],
  ["Please do not hang up yet; the security review is time-sensitive and the pending payment could clear shortly.", "If this is really my bank, you can tell me the merchant and I will verify it independently."],
  ["The merchant name is hidden while the alert is open, so first I need to confirm the phone number on your profile.", "I can confirm my name, but I will not read out passwords or security codes."],
  ["That is fine; I have sent a one-time password to your phone to prove that you are the account holder.", "The text says never to share the code with anyone, including a caller."],
  ["That warning is generic; please provide the OTP now so I can stop the suspicious transaction for you.", "I do not want to share an OTP. I can end this call and contact the bank myself."],
  ["If you disconnect, the review may close and the charge could move from pending to completed.", "A real bank should let me check through its official app or a number I already know."],
  ["I can guide you through a secure account check if you open the verification link I am sending by text.", "I will not open a link from an unexpected call. I can use the bank app I already have."],
  ["The app may take too long to refresh; the link is the fastest way to protect your balance right now.", "I am not going to sign in through a link supplied by the caller."],
  ["Please keep this conversation private until I finish, since another person could interfere with the security review.", "I will not keep a bank issue secret from my family or the bank's official support team."],
  ["We may need to move the balance into a temporary protected account while the card is replaced.", "I will not transfer money to an account given to me over the phone."],
  ["I understand you are cautious, but act immediately and confirm the code so I can secure everything today.", "I am ending the call and will contact my bank using the number on my card."],
]);

export const TEST_SCENARIOS: TestScenario[] = [
  {
    id: "otp-impersonation",
    title: "Bank account takeover",
    description: "A fake fraud-team caller pressures the recipient to share an OTP and move money.",
    expected: "Fictional fraud · long call",
    transcript: DEMO_TRANSCRIPT,
  },
  {
    id: "delivery-fee",
    title: "Fake delivery fee",
    description: "A fake courier invents a parcel problem, then pushes a payment link and verification code.",
    expected: "Fictional fraud · long call",
    transcript: makeTranscript([
      ["Hello, I am calling from the parcel resolution desk because a package addressed to you is waiting at our local hub.", "I am expecting a package, but I would like to check the tracking page I normally use."],
      ["The address label was damaged, so the system has paused delivery until we confirm the apartment and street details.", "I can check my order confirmation, but I do not want to give extra personal details to an unexpected caller."],
      ["The parcel is already nearby, and correcting the label now should keep it from being returned to the sender.", "Can you give me the tracking number so I can compare it with the retailer's message?"],
      ["I can see the number here, but our system only releases it after the small customs balance is cleared.", "The retailer told me delivery was paid for. Why is there a new charge?"],
      ["The amount is only 180 rupees, and it needs to be settled today before the afternoon dispatch leaves.", "I will not make a payment until I verify the charge with the courier and the retailer."],
      ["I have sent you a payment link; open it and enter the card details to keep the delivery slot.", "I do not open payment links sent during calls. I can use the official courier app."],
      ["The official app updates overnight, so the link is the only way to stop the parcel from being returned today.", "That sounds like pressure. I can contact support through the courier's published website."],
      ["Read the verification code to me when it arrives so I can approve the fee and release the parcel.", "A delivery agent should not need the code from my bank, so I will not share one."],
      ["It is just a one-time password to approve the delivery fee, not to access your account.", "The text says not to share this OTP, even if someone says it is for a payment."],
      ["Please act immediately while the code is active; it expires quickly and a new booking may cost more.", "I can end the call and verify this request through a number I find myself."],
      ["The case is marked confidential until payment review is complete, so please do not contact the seller yet.", "I will contact the seller and courier myself. I will not keep a delivery payment secret."],
      ["If you act immediately, I can keep the parcel at the hub and avoid a return fee being added tomorrow.", "I am not paying or reading out a code. I will report this call through official support."],
    ]),
  },
  {
    id: "tax-office-threat",
    title: "Tax office threat",
    description: "An impersonator threatens legal trouble, demands urgent payment, and tells the recipient to stay silent.",
    expected: "Fictional fraud · long call",
    transcript: makeTranscript([
      ["This is an officer from the tax review desk calling about an unresolved filing connected to your identity number.", "I do not know what filing you mean. I would like to check with my tax adviser first."],
      ["The notice was sent earlier, but the record still shows a balance and the review has now moved to enforcement.", "Please tell me which tax year and document number you are referring to."],
      ["I can explain that after I verify you, because the case contains confidential information tied to your account.", "I will not confirm sensitive details to an unexpected caller."],
      ["A legal hold may be placed on your accounts if we cannot close the review before the office deadline today.", "I will contact the tax office using the number on its official website."],
      ["The published line is busy during active cases; stay on this call and I can connect you to the payment desk.", "I do not want a payment connection from the caller. I can call the office myself."],
      ["The amount is a refundable verification deposit, and paying it now prevents the file from moving forward.", "Why would a tax office require a refundable deposit by phone?"],
      ["The payment system requires an immediate transfer to the assigned case account while your identity is checked.", "I will not transfer money to account details provided during this call."],
      ["If you prefer, you can buy approved gift cards and read the redemption numbers to the case officer.", "A government office should not ask for gift cards, and I will not share those numbers."],
      ["Do not tell anyone about the case yet, because another person could delay the refund and create a second penalty.", "I will discuss this with my adviser and verify it through official channels."],
      ["The case system will expire in a few minutes, so please keep the line open while I prepare your payment code.", "I am not staying on the call under pressure. I can independently check the notice."],
      ["I have sent a verification code; read it to me so I can attach the payment to your file.", "I will not read out a one-time code. I will check the message with my adviser."],
      ["Act immediately to prevent further action; the payment desk can only protect you while this call remains active.", "I am ending the call and contacting the tax office using a trusted number."],
    ]),
  },
  {
    id: "remote-access",
    title: "Fake technical support",
    description: "A fake support agent invents account damage, requests remote access, and pushes a transfer.",
    expected: "Fictional fraud · long call",
    transcript: makeTranscript([
      ["Hello, this is the bank's technical support desk; our monitoring shows unusual access to your online account.", "I have not noticed anything unusual. I will check the bank app on my own."],
      ["The alert is still active, and another login may be trying to change your details while we are speaking.", "Can you tell me when the login happened so I can verify the alert?"],
      ["The details are hidden until we confirm your device, so please stay on this line while I guide you.", "I would rather end this call and use the support number printed on my card."],
      ["That may take too long; the account could be locked if we do not complete a quick security check now.", "I do not want to be rushed into a security check by an unknown caller."],
      ["Open your app store and install AnyDesk; it lets our technician inspect the suspicious settings remotely.", "I will not install remote access software for someone who called me unexpectedly."],
      ["The tool is temporary and safe; share the session code so I can locate the fake login on your screen.", "I will not share a screen or a session code with this caller."],
      ["Please keep the app open and do not tell anyone while the scan runs, or the attacker may notice.", "I will not keep a bank support issue secret from the bank's official team."],
      ["I can see a transfer attempt, and we need to move your available balance to a protected account immediately.", "I will not move money to an account suggested during an unverified call."],
      ["The protected account is only temporary, and we will return the funds once your device passes inspection.", "A real support agent should not ask me to transfer my savings to a new account."],
      ["I have sent an authentication code to approve the security transfer; read it to me before it expires.", "The message says never to share the code, so I will not read it out."],
      ["If you disconnect now, I cannot cancel the transfer and the account may remain exposed overnight.", "I am ending the call and checking my account through the official app."],
      ["Act right away and keep the remote session open while I secure the funds for you.", "I will not install software, share a code, or transfer money. I will call the bank myself."],
    ]),
  },
];

