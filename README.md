# EchoGuard

**Understand the wording. Review the evidence.**

EchoGuard is a browser-only transcript review prototype for exploring how scam and social-engineering warning signals could be explained. Paste a transcript or load one of four long, fictional fraud-call scripts, then inspect the caller lines that match each rule.

> **Prototype limits:** EchoGuard uses deterministic phrase rules, not a trained fraud model. It does not record or transcribe calls, verify caller identity, or determine whether a caller is legitimate. A low signal band is not proof that a conversation is safe. Do not use the result as the only basis for a financial or security decision.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8)

---

## What is in the prototype

| Page | What it does |
|---|---|
| / | Introduces the transcript-first prototype and its actual limits |
| /analyze | Opens with a long fictional fraud call ready to review; offers three other fraud scripts and accepts pasted text |
| /dashboard | Shows reviews saved in the current browser, with local signal counts and risk-band distribution |
| /reports/[id] | Opens one locally saved report, with evidence, transcript, safety guidance, and JSON export |

### Current signal rules

- Urgency and pressure
- Requests for authentication secrets
- Claims of authority
- Unsafe verification steps such as remote-access apps or unexpected links
- Payment or transfer pressure
- Secrecy and isolation tactics

Rules only score lines labeled as coming from the caller. User lines remain visible as context. All four scripted examples are fictional fraud attempts, each with a longer back-and-forth for reviewing how the wording rules behave.

The 0–100 wording score combines matched signal types and repeated caller lines with diminishing returns. It is a prototype review aid, not a calibrated probability of fraud.

### Local data

Analysis runs in the browser and needs no API key. Only reviews you opt into saving use browser local storage on the current device and browser. They are not sent to a server or automatically available on another device. Download a JSON report to keep a portable copy.

EchoGuard does not currently accept audio or run speech-to-text. The timeline positions are estimates based on transcript length, not timestamps from a recording.

---

## Stack

- Next.js App Router and TypeScript
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React

## Run locally

~~~
git clone https://github.com/debxarjun/echoguard.git
cd echoguard
npm install
npm run dev
~~~

Open localhost:3000.

Available scripts:

~~~
npm run build
npm run start
npm run lint
~~~

---

## Responsible-use note

The rule engine is intentionally simple and visible so the prototype can be inspected and evaluated. It can miss threats, overreact to benign phrases, and cannot verify a caller. Treat each match as a prompt to check the request independently through an official contact method.

