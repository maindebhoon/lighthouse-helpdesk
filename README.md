# Lighthouse — Grounded Policy Intelligence

**Lighthouse** is an enterprise Retrieval-Augmented Generation (RAG) helpdesk that lets employees ask questions about company HR, IT, Finance, and Remote Work policies and receive strictly cited answers—while giving admins real-time visibility into what people ask, what goes unanswered, and which policy documents need to be written next.

---

## The Problem It Solves

In most growing organizations, internal policies live in scattered PDFs, wikis, and onboarding folders:

- **Employees** waste time searching outdated documents or ping HR and IT channels with the same recurring questions (PTO rollover, laptop security, travel limits, home office stipends).
- **HR & IT teams** spend hours answering repetitive tickets manually instead of focusing on high-value work.
- **Generic AI chatbots hallucinate** plausible-sounding answers when a company policy does not exist, creating compliance and HR liability.
- **Admins have zero visibility** into which internal policies are missing or unclear until complaints pile up.

### How Lighthouse Solves It

1. **Strictly Grounded Answers with Citations**: Every response is synthesized solely from indexed policy chunks and includes clickable source citations showing the exact document, section, chunk number, and similarity score.
2. **Explicit "No-Answer" Guardrail**: When uploaded policies do not support an answer, Lighthouse refuses to guess and automatically logs the query as a **Knowledge Gap**.
3. **Closed-Loop Knowledge Gap Workflow**: Admins review unanswered questions in Analytics and launch a pre-filled policy draft in Documents to close the gap immediately.
4. **Live Retrieval Mode Comparison**: Toggle between semantic vector retrieval (**Embeddings + LLM**) and deterministic lexical search (**Keyword Match**) directly inside the Ask workspace.

---

## Core Screens & Capabilities

| Screen | Purpose | Key Capabilities |
| :--- | :--- | :--- |
| **Home** | Full-bleed video landing view | Single-viewport entry displaying live average retrieval latency, answer coverage, helpfulness rating, and indexed chunk count. |
| **Ask** | Employee self-service RAG helpdesk | Natural-language policy Q&A, Embeddings + LLM vs. Keyword Match toggle, clickable Source Chunk Inspector, no-answer refusal guardrail, and **Yes / No** helpfulness ratings. |
| **Documents** | Policy ingestion & chunk management | Drag-and-drop `.txt` and `.md` upload, in-app Markdown policy editor, automatic section-aware chunking (~720-character chunks), expandable chunk inspector, category filtering, and Admin/Employee role gating. |
| **Analytics** | Admin telemetry & gap discovery | Live KPIs (questions asked, share answered, helpful rating, open gaps), most-asked questions (click to re-test in Ask), unanswered Knowledge Gaps with one-click **Draft Policy Doc**, and filterable query/feedback audit log. |
| **AWS Stack** | Production architecture blueprint | Interactive ingestion and query pipeline diagram, 10-layer AWS stack table, 6-week delivery roadmap, 4-step deployment runbook, and copyable TypeScript blueprints (`AWS CDK`, `Ingest Lambda`, `Query Lambda`, `GitHub Actions`). |

> **Role Preview (Cognito Simulation):** Use the top-right **Admin / Employee** pill to test role-based access control. **Admin** unlocks policy upload, editing, deletion, and gap drafting; **Employee** enforces read-only document browsing while allowing Q&A and answer feedback.

---

## Architecture Overview

### 1. Live Application Pipeline (This Repository)

```text
Employee Question
   │
   ▼
Next.js App Router (/api/ask)
   ├── [Keyword Mode] ──► TF-IDF / Stemmed Lexical Scorer (lib/chunker.ts)
   └── [Embeddings Mode]
          ├── 1. Embed query & policy chunks via gemini-embedding-2 (server-side cached)
          ├── 2. Rank top-5 chunks via Cosine Similarity + exact-term tie-breaker
          ├── 3. Enforce similarity floor (< 0.44 triggers immediate No-Answer refusal)
          └── 4. Synthesize structured JSON via gemini-4-hydrogen
                 (strict system prompt: answer ONLY from chunks + return citedChunkIds)
   │
   ▼
Cited Answer + Source Chunk Inspector + Yes/No Feedback ──► Live Analytics & Gap Log
```

### 2. Target Production AWS Architecture

```text
INGESTION FLOW (Admin Upload)
[Admin Upload .md/.txt/.pdf]
   ──► [Amazon S3 (SSE-KMS)]
   ──► [S3 ObjectCreated Event]
   ──► [AWS Lambda: Parse & Chunk]
   ──► [Amazon Bedrock: Titan Embeddings]
   ──► [Amazon RDS PostgreSQL + pgvector (HNSW)]

QUERY & ANALYTICS FLOW (Employee Ask)
[React SPA on S3 + CloudFront]
   ──► [Amazon Cognito (JWT: employee / admin)]
   ──► [API Gateway + Retrieval Lambda]
   ──► [pgvector Top-K Cosine Search]
   ──► [Amazon Bedrock LLM (Grounded Synthesis + No-Answer Fallback)]
   ──► [DynamoDB Query & Feedback Logs] ──► [Amazon Athena Dashboards]
                                        └──► [CloudWatch Alarms & Billing Guard]
```

---

## Tech Stack

### Live Web Application (Current Codebase)

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, `motion/react`, `lucide-react`, Font Awesome 6.5.2 |
| **Typography** | `BubbledotICG-FinePos` (retro dot-matrix display), `Inter` (UI), `JetBrains Mono` (code & tabular metrics) |
| **AI & Vector Retrieval** | Server-side `@google/genai` SDK (`gemini-embedding-2` for embeddings + `gemini-4-hydrogen` with structured JSON output) |
| **Chunking & Fallback Search** | Custom Markdown section-aware chunker + TF-IDF lexical matcher (`lib/chunker.ts`) |
| **Markdown Rendering** | `react-markdown` with `@tailwindcss/typography` |
| **Client State** | React state persisted to `localStorage` with one-click demo reset |

### Target Production AWS Stack (Blueprint)

| Layer | Choice |
| :--- | :--- |
| **Frontend** | React + TypeScript + Vite, hosted on Amazon S3 + CloudFront (OAC) |
| **Auth** | Amazon Cognito User Pool (`employee` and `admin` role groups) |
| **API** | Amazon API Gateway + AWS Lambda (Node.js / TypeScript) |
| **Ingestion** | S3 upload event → Lambda parse & chunk → embeddings |
| **Vector Store** | Amazon RDS PostgreSQL + `pgvector` (HNSW index) |
| **LLM & Embeddings** | Amazon Bedrock |
| **Logs & Analytics** | Amazon DynamoDB for query & feedback logs, Amazon Athena for dashboard queries |
| **Infrastructure as Code** | AWS CDK (TypeScript) |
| **CI / CD** | GitHub Actions (lint, typecheck, 40-question RAG evaluation suite, CDK + S3/CloudFront deploy) |
| **Monitoring** | Amazon CloudWatch logs, p95 latency/5xx alarms, and billing alarm |

---

## Project Structure

```text
.
├── app/
│   ├── api/ask/route.ts        # Server-side RAG API (gemini-embedding-2 + gemini-4-hydrogen)
│   ├── globals.css             # Design tokens, dot-matrix display rules, animations & dark glass UI
│   ├── layout.tsx              # Root metadata and font/icon CDN setup
│   └── page.tsx                # Root Server Component mounting LighthouseApp
├── components/
│   ├── Header.tsx              # Desktop white pill nav, 3-dot active indicator, role switcher & mobile sheet
│   ├── HomeHero.tsx            # Single-viewport video hero, enterprise trust row & animated stats footer
│   ├── AskWorkspace.tsx        # Grounded Q&A feed, mode switcher, citation inspector & Yes/No feedback
│   ├── DocumentsWorkspace.tsx  # .txt/.md upload, policy writer modal, chunk inspector & category filters
│   ├── AnalyticsWorkspace.tsx  # KPIs, most-asked queries, knowledge gap workflows & DynamoDB/Athena log table
│   ├── AwsBlueprintWorkspace.tsx # Interactive AWS pipeline diagram, stack table, roadmap & copyable code
│   └── LighthouseApp.tsx       # Client shell managing persistent state, video backdrop & view transitions
├── lib/
│   ├── chunker.ts              # Section-aware Markdown/text chunker & TF-IDF keyword search engine
│   ├── gemini.ts               # Shared server-side @google/genai client & SHA-256 embedding cache
│   ├── sample-data.ts          # 4 self-written sample policies, initial logs & AWS CDK/Lambda blueprints
│   └── types.ts                # Core TypeScript domain types
└── .env.example                # Required environment variables template
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- A Gemini API key configured as `GEMINI_API_KEY` (server-side only; never exposed to the browser)

### Environment Setup

Copy `.env.example` to `.env.local` and set your environment variables:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

### Run Locally

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev

# Run ESLint checks
npm run lint

# Build for production
npm run build
```

---

## 6-Week Production Delivery Plan (AWS)

1. **Week 1 — Foundation & Auth**: Set up monorepo, AWS CDK TypeScript skeleton, Cognito User Pool (`employee` / `admin` groups), and frontend shell.
2. **Week 2 — Document Ingestion**: Wire S3 upload notifications, Lambda parser/chunker, Bedrock embeddings, and RDS `pgvector` schema migrations.
3. **Week 3 — Retrieval & Cited API**: Build API Gateway + retrieval Lambda with cosine similarity threshold, citation ID mapping, and no-answer refusal fallback.
4. **Week 4 — Helpdesk UI & Feedback**: Ship employee Ask UI with clickable source chips, admin Documents management, and Yes/No rating controls.
5. **Week 5 — Logging & Gap Analytics**: Persist query/feedback logs to DynamoDB, query via Athena, and surface unanswered knowledge gaps to admins.
6. **Week 6 — Evaluation & CI/CD**: Run a 40-question evaluation suite measuring answer accuracy and refusal precision, configure GitHub Actions, deploy, and finalize documentation.

## AWS Production Deployment Steps

1. **Bootstrap & Deploy Infrastructure**: Run `npx cdk bootstrap && npx cdk deploy LighthouseStack` to provision S3, Cognito, RDS `pgvector`, Lambdas, API Gateway, DynamoDB, and CloudFront.
2. **Build & Publish Frontend**: Build the production bundle, sync `dist/` to the frontend S3 bucket, and create a CloudFront cache invalidation (`/*`).
3. **Secrets & Cost Controls**: Store database credentials in AWS Secrets Manager and attach a CloudWatch billing alarm to cap spend.
4. **CI/CD Automation**: Use GitHub Actions with AWS OIDC to run tests, the 40-question RAG eval suite, and deployments on every push to `main`.

---

## Data Privacy Note

All preloaded policies (`HR_PTO_and_Leave_Policy.md`, `IT_Security_and_Laptop_Setup.md`, `Expense_and_Travel_Reimbursement.md`, and `Remote_Work_and_Equipment_Stipend.md`) and analytics entries are **fictional, self-written sample documents** for demonstration and interview purposes. Never upload confidential or proprietary company documents into public demos.
