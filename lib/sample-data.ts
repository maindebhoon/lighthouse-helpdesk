import { chunkDocument } from './chunker';
import type { PolicyCategory, PolicyDocument, QueryLogEntry } from './types';

interface RawDocSeed {
  id: string;
  title: string;
  fileName: string;
  category: PolicyCategory;
  uploadedAt: string;
  uploadedBy: string;
  content: string;
}

const RAW_SEED_DOCS: RawDocSeed[] = [
  {
    id: 'doc-hr-pto',
    title: 'HR Paid Time Off & Leave Policy',
    fileName: 'HR_PTO_and_Leave_Policy.md',
    category: 'HR & Leave',
    uploadedAt: '2026-10-14',
    uploadedBy: 'People Ops Admin',
    content: `# Paid Time Off (PTO) Accrual
Full-time employees accrue 20 days of Paid Time Off (PTO) per calendar year, earned monthly at 1.67 days per month. Employees who complete 3 years of tenure increase to 25 days per year. Up to 5 unused PTO days may roll over into the following calendar year and must be used by March 31.

# Requesting Time Off
Requests for 1 to 3 consecutive days require manager approval at least 5 business days in advance via Workday. Extended vacations of 4 or more business days require 15 business days of notice so teams can plan coverage.

# Sick Leave & Wellness Days
In addition to PTO, employees receive 10 paid sick and mental wellness days per calendar year. Sick leave does not roll over. A doctor's note is only required for absences exceeding 5 consecutive business days.

# Parental Leave
Full-time employees who have completed at least 6 months of service receive 16 weeks of 100% paid parental leave following the birth, adoption, or foster placement of a child. Leave may be taken continuously or in two blocks within the first 12 months.

# Company Holidays
Northstar Labs observes 11 paid public holidays per year plus a company-wide winter recharge shutdown between December 24 and January 1.`,
  },
  {
    id: 'doc-it-security',
    title: 'IT Security & Laptop Setup Guide',
    fileName: 'IT_Security_and_Laptop_Setup.md',
    category: 'IT & Security',
    uploadedAt: '2026-10-22',
    uploadedBy: 'IT Security Admin',
    content: `# Standard Laptop Provisioning
New hires choose between a 14-inch MacBook Pro (M4 Pro, 32GB RAM) or a ThinkPad X1 Carbon running Ubuntu LTS. Laptops arrive pre-enrolled in Jamf or Kandji MDM with full-disk FileVault/LUKS encryption enabled before first login. Standard hardware refresh cycles occur every 36 months.

# Multi-Factor Authentication & Passwords
All corporate accounts—including Okta SSO, Google Workspace, GitHub Enterprise, and AWS SSO—require hardware FIDO2 security keys (YubiKey 5C) or Okta FastPass. SMS-based two-factor authentication is strictly prohibited. Password sharing is forbidden; use 1Password Business vaults for team credentials.

# VPN & Production Access
Corporate SaaS tools do not require a VPN. Accessing staging or production VPC resources, RDS databases, or internal admin panels requires WireGuard VPN via Tailscale Enterprise plus a time-bound AWS IAM Identity Center session (maximum 4-hour token lifetime).

# Reporting Lost Devices & Phishing
If a company laptop or phone is lost or stolen, notify IT Security immediately in #sec-incident or email security@northstar-sample.example within 2 hours so MDM remote wipe can be triggered. Forward suspicious emails directly to phishing@northstar-sample.example—never open unexpected attachments.`,
  },
  {
    id: 'doc-expense-travel',
    title: 'Expense & Business Travel Policy',
    fileName: 'Expense_and_Travel_Reimbursement.md',
    category: 'Finance & Travel',
    uploadedAt: '2026-11-01',
    uploadedBy: 'Finance Ops Admin',
    content: `# Airfare & Lodging Limits
Domestic economy flights under 6 hours must be booked at least 14 days in advance via Navan. International flights exceeding 7 hours are eligible for Premium Economy. Standard hotel nightly caps are $275/night in tier-2 cities and $375/night in high-cost metros (New York, San Francisco, London, Tokyo).

# Daily Meal Per Diem
While traveling for company business, employees may expense up to $85 per day for personal meals and non-alcoholic beverages. Client dinners require pre-approval from a Director and are capped at $110 per attendee including tax and gratuity.

# Receipt Submission & Payout Timing
Itemized receipts are mandatory for any single expense over $25 and must be uploaded to Ramp within 15 days of trip completion. Approved out-of-pocket reimbursements are paid via direct deposit within 7 business days.

# Non-Reimbursable Items
Personal entertainment, airline lounge upgrades (unless traveling 10+ trips/year), parking fines, traffic citations, and companion travel costs are not reimbursable.`,
  },
  {
    id: 'doc-remote-stipend',
    title: 'Remote Work & Home Office Stipend',
    fileName: 'Remote_Work_and_Equipment_Stipend.md',
    category: 'Workplace & Remote',
    uploadedAt: '2026-11-08',
    uploadedBy: 'People Ops Admin',
    content: `# Hybrid & Remote Schedule
Northstar Labs operates a hybrid-flexible schedule. Employees located within 40 miles of a hub office are encouraged to attend Tuesday and Wednesday collaboration days, while designated remote employees may work from anywhere within their payroll country. Core overlap hours across all teams are 10:00 AM to 3:00 PM Eastern Time.

# One-Time Home Office Setup Stipend
New hires receive a $1,200 one-time home office stipend after their start date to purchase an ergonomic chair, standing desk, external 4K monitor, webcam, or lighting. Purchases must be submitted through Ramp under the "Home Office Setup" category within the first 6 months. Equipment purchased with this stipend remains the employee's property after 12 months of employment.

# Monthly Connectivity & Coworking Allowance
All employees receive $75 per month for high-speed home internet (auto-reimbursed on payroll) and up to $250 per quarter for approved local coworking day passes when working remotely.

# Working Temporarily Abroad
Employees may work temporarily from an approved international country for up to 20 business days per calendar year with manager and Legal sign-off submitted 3 weeks prior to travel.`,
  },
];

export function createInitialDocuments(): PolicyDocument[] {
  return RAW_SEED_DOCS.map((doc) => ({
    ...doc,
    chunks: chunkDocument({
      docId: doc.id,
      docTitle: doc.title,
      fileName: doc.fileName,
      category: doc.category,
      content: doc.content,
    }),
  }));
}

export function createInitialLogs(docs: PolicyDocument[]): QueryLogEntry[] {
  const findChunk = (docId: string, index = 0) => {
    const d = docs.find((item) => item.id === docId);
    const c = d?.chunks[index];
    if (!c) return [];
    return [
      {
        chunkId: c.id,
        docId: c.docId,
        docTitle: c.docTitle,
        fileName: c.fileName,
        sectionTitle: c.sectionTitle,
        chunkIndex: c.chunkIndex,
        excerpt: c.content.slice(0, 190) + (c.content.length > 190 ? '...' : ''),
        content: c.content,
        score: 0.91,
      },
    ];
  };

  return [
    {
      id: 'log-1',
      question: 'How many PTO days roll over into next year?',
      answer:
        'Full-time employees may roll over up to **5 unused PTO days** into the next calendar year, and rolled-over days must be used by **March 31**.',
      answered: true,
      citations: findChunk('doc-hr-pto', 0),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 118,
      timestamp: '2026-11-29T16:40:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-2',
      question: 'What is the home office setup stipend for new hires?',
      answer:
        'New hires receive a **$1,200 one-time home office stipend** via Ramp ("Home Office Setup") within their first 6 months for ergonomic gear, desks, or monitors. Items become employee property after 12 months.',
      answered: true,
      citations: findChunk('doc-remote-stipend', 1),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 124,
      timestamp: '2026-11-29T15:12:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-3',
      question: 'What is the company pet bereavement leave policy?',
      answer:
        'No matching policy was found in the uploaded company documents covering pet bereavement leave. This question has been logged as a knowledge gap for HR admins.',
      answered: false,
      citations: [],
      helpful: null,
      retrievalMode: 'embeddings',
      latencyMs: 96,
      timestamp: '2026-11-29T14:22:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-4',
      question: 'How do I report a lost company laptop?',
      answer:
        'Notify IT Security within **2 hours** in **#sec-incident** or by emailing **security@northstar-sample.example** so IT can immediately initiate an MDM remote wipe.',
      answered: true,
      citations: findChunk('doc-it-security', 3),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 112,
      timestamp: '2026-11-29T11:05:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-5',
      question: 'What is the daily meal per diem during business travel?',
      answer:
        'Employees traveling for business may expense up to **$85 per day** for personal meals and non-alcoholic beverages. Receipts are required for any expense over $25.',
      answered: true,
      citations: findChunk('doc-expense-travel', 1),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 131,
      timestamp: '2026-11-28T17:45:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-6',
      question: 'Do contractors qualify for paid parental leave?',
      answer:
        'The uploaded HR Leave Policy specifies 16 weeks of paid parental leave for full-time employees with 6+ months of service, but does not state contractor eligibility. Logged as a knowledge gap.',
      answered: false,
      citations: [],
      helpful: 'no',
      retrievalMode: 'embeddings',
      latencyMs: 109,
      timestamp: '2026-11-28T15:30:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-7',
      question: 'How many PTO days roll over into next year?',
      answer:
        'Up to **5 unused PTO days** roll over into the next calendar year and must be used by **March 31**.',
      answered: true,
      citations: findChunk('doc-hr-pto', 0),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 115,
      timestamp: '2026-11-28T13:18:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-8',
      question: 'Is SMS 2FA allowed for Okta or AWS SSO?',
      answer:
        'No. **SMS-based two-factor authentication is strictly prohibited.** All corporate accounts require hardware FIDO2 security keys (YubiKey 5C) or Okta FastPass.',
      answered: true,
      citations: findChunk('doc-it-security', 1),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 121,
      timestamp: '2026-11-28T10:40:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-9',
      question: 'What is the international mobile roaming reimbursement cap?',
      answer:
        'No uploaded Finance or IT document covers international mobile roaming reimbursement limits. This question has been recorded as a knowledge gap.',
      answered: false,
      citations: [],
      helpful: null,
      retrievalMode: 'embeddings',
      latencyMs: 102,
      timestamp: '2026-11-27T18:02:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-10',
      question: 'How long can I work temporarily from another country?',
      answer:
        'Employees may work temporarily from an approved international country for up to **20 business days per calendar year**, provided manager and Legal approval is submitted 3 weeks ahead.',
      answered: true,
      citations: findChunk('doc-remote-stipend', 3),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 128,
      timestamp: '2026-11-27T14:50:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-11',
      question: 'What is the home office setup stipend for new hires?',
      answer:
        'New hires get a **$1,200 one-time stipend** in Ramp within their first 6 months for ergonomic furniture, monitors, and lighting.',
      answered: true,
      citations: findChunk('doc-remote-stipend', 1),
      helpful: 'yes',
      retrievalMode: 'keyword',
      latencyMs: 14,
      timestamp: '2026-11-27T11:22:00Z',
      askedByRole: 'employee',
    },
    {
      id: 'log-12',
      question: 'When are hotel stays eligible for the $375 nightly cap?',
      answer:
        'The **$375/night** lodging cap applies to high-cost metro cities: New York, San Francisco, London, and Tokyo. Tier-2 cities are capped at $275/night.',
      answered: true,
      citations: findChunk('doc-expense-travel', 0),
      helpful: 'yes',
      retrievalMode: 'embeddings',
      latencyMs: 126,
      timestamp: '2026-11-26T16:15:00Z',
      askedByRole: 'employee',
    },
  ];
}

export const SAMPLE_QUESTIONS = [
  {
    label: 'PTO rollover & deadline',
    question: 'How many unused PTO days can roll over and when do they expire?',
    isGapTest: false,
  },
  {
    label: 'VPN & production access',
    question: 'Do I need a VPN for SaaS apps or only for production databases?',
    isGapTest: false,
  },
  {
    label: 'Home office & internet stipend',
    question: 'What home office equipment and monthly internet allowances are offered?',
    isGapTest: false,
  },
  {
    label: 'Travel hotel & meal limits',
    question: 'What are the hotel caps and daily meal per diem for business travel?',
    isGapTest: false,
  },
  {
    label: 'Test no-answer guardrail',
    question: 'Does the company reimburse tuition for part-time MBA programs?',
    isGapTest: true,
  },
];

export interface AwsNodeSpec {
  id: string;
  flow: 'ingestion' | 'query' | 'ops';
  step: string;
  service: string;
  role: string;
  detail: string;
  securityNote: string;
}

export const AWS_ARCHITECTURE_NODES: AwsNodeSpec[] = [
  {
    id: 's3-upload',
    flow: 'ingestion',
    step: '01',
    service: 'Amazon S3 (Policy Bucket)',
    role: 'Document Storage & Event Trigger',
    detail:
      'Admins upload .md, .txt, or .pdf policy documents via pre-signed URLs. S3 emits an ObjectCreated event directly to the ingestion Lambda.',
    securityNote: 'SSE-KMS encryption at rest, Block Public Access enabled, bucket versioning on.',
  },
  {
    id: 'lambda-ingest',
    flow: 'ingestion',
    step: '02',
    service: 'AWS Lambda (Ingestion)',
    role: 'Parse, Chunk & Embed',
    detail:
      'Node.js/TypeScript Lambda reads the uploaded file, splits sections into overlapping ~500-token chunks with metadata, and batches embedding calls.',
    securityNote: 'Least-privilege IAM role scoped strictly to s3:GetObject, bedrock:InvokeModel, and VPC RDS access.',
  },
  {
    id: 'bedrock-embed',
    flow: 'ingestion',
    step: '03',
    service: 'Amazon Bedrock (Titan Embeddings)',
    role: 'Vector Generation',
    detail:
      'Converts each policy chunk into dense vector representations without data leaving the AWS account boundary or training foundation models.',
    securityNote: 'PrivateLink VPC endpoint prevents traffic from traversing the public internet.',
  },
  {
    id: 'rds-pgvector',
    flow: 'ingestion',
    step: '04',
    service: 'Amazon RDS PostgreSQL + pgvector',
    role: 'Vector & Metadata Store',
    detail:
      'Stores document metadata, chunk text, section headings, and HNSW-indexed vector embeddings for low-latency cosine similarity search.',
    securityNote: 'Private subnet only; credentials rotated via AWS Secrets Manager.',
  },
  {
    id: 'cloudfront-ui',
    flow: 'query',
    step: '01',
    service: 'S3 + CloudFront + Cognito',
    role: 'Frontend & RBAC Auth',
    detail:
      'Static React + TypeScript SPA served globally via CloudFront. Amazon Cognito issues JWTs with employee and admin group claims.',
    securityNote: 'Origin Access Control (OAC) enforces CloudFront-only reads; Cognito authorizer protects all API routes.',
  },
  {
    id: 'apigw-query',
    flow: 'query',
    step: '02',
    service: 'API Gateway + Lambda (Retrieval)',
    role: 'Embed Query & Top-K Search',
    detail:
      'Validates Cognito JWT, embeds the employee question via Bedrock, queries top-K chunks from pgvector with a strict similarity threshold.',
    securityNote: 'Per-user throttling and WAF rate-limiting prevent abuse and runaway LLM spend.',
  },
  {
    id: 'bedrock-llm',
    flow: 'query',
    step: '03',
    service: 'Amazon Bedrock (Claude / Nova LLM)',
    role: 'Grounded Answer + No-Answer Fallback',
    detail:
      'Synthesizes a concise cited answer strictly from retrieved chunks. If similarity or evidence falls short, returns an explicit "no answer" refusal.',
    securityNote: 'System prompt enforces strict citation IDs; zero external web calls or hallucinated guesses.',
  },
  {
    id: 'dynamo-athena',
    flow: 'ops',
    step: '04',
    service: 'DynamoDB + Athena + CloudWatch',
    role: 'Logs, Gap Analytics & Alarms',
    detail:
      'Every question, cited chunk, latency, and Yes/No feedback vote writes to DynamoDB. Scheduled export feeds Athena for admin gap analytics.',
    securityNote: 'CloudWatch alarms monitor 5xx error rates, p95 latency, and monthly AWS billing thresholds.',
  },
];

export const TECH_STACK_ROWS = [
  { layer: 'Frontend', choice: 'React + TypeScript + Vite, hosted on S3 + CloudFront' },
  { layer: 'Auth', choice: 'Amazon Cognito (employee and admin roles)' },
  { layer: 'API', choice: 'API Gateway + Lambda (Node.js / TypeScript)' },
  { layer: 'Ingestion', choice: 'S3 upload event → Lambda parse & chunk → embeddings' },
  { layer: 'Vector Store', choice: 'Amazon RDS PostgreSQL + pgvector (HNSW index)' },
  { layer: 'LLM & Embeddings', choice: 'Amazon Bedrock (swap-in Gemini API in this live sandbox)' },
  { layer: 'Logs & Analytics', choice: 'DynamoDB for query & feedback logs, Athena for dashboards' },
  { layer: 'Infrastructure as Code', choice: 'AWS CDK (TypeScript)' },
  { layer: 'CI / CD', choice: 'GitHub Actions (eval suite + deploy on main)' },
  { layer: 'Monitoring', choice: 'CloudWatch logs, p95 latency alarms & billing alarm' },
];

export const SIX_WEEK_PLAN = [
  {
    week: 'Week 1',
    title: 'Foundation, CDK Skeleton & Auth',
    detail: 'Set up monorepo, AWS CDK TypeScript stack skeleton, Cognito User Pool (employee/admin groups), and React shell.',
  },
  {
    week: 'Week 2',
    title: 'Document Ingestion Pipeline',
    detail: 'Wire S3 upload events, Lambda parser/chunker, Bedrock embeddings, and pgvector HNSW table migrations.',
  },
  {
    week: 'Week 3',
    title: 'Retrieval & Cited Answer API',
    detail: 'Build API Gateway + retrieval Lambda with cosine similarity threshold, citation mapping, and no-answer fallback.',
  },
  {
    week: 'Week 4',
    title: 'Helpdesk UI & Feedback Loop',
    detail: 'Ship employee Ask interface with clickable source chips, admin Documents upload/delete, and Yes/No rating actions.',
  },
  {
    week: 'Week 5',
    title: 'Query Logging & Gap Analytics',
    detail: 'Persist query + feedback logs to DynamoDB, query via Athena, and surface unanswered knowledge gaps to admins.',
  },
  {
    week: 'Week 6',
    title: '40-Question Eval Suite & CI/CD',
    detail: 'Run automated accuracy & refusal eval suite (40 golden questions), configure GitHub Actions, deploy, and document.',
  },
];

export const DEPLOYMENT_STEPS = [
  {
    step: '01',
    title: 'Bootstrap & Deploy Infrastructure',
    summary: 'Provision VPC, RDS pgvector, S3 buckets, Cognito, Lambdas, API Gateway, DynamoDB, and CloudFront.',
    command: 'npx cdk bootstrap && npx cdk deploy LighthouseStack --require-approval never',
  },
  {
    step: '02',
    title: 'Build Frontend & Invalidate CloudFront',
    summary: 'Compile the TypeScript web bundle, sync assets to the frontend S3 bucket, and flush edge caches.',
    command: 'npm run build && aws s3 sync dist/ s3://$FRONTEND_BUCKET --delete && aws cloudfront create-invalidation --distribution-id $CF_DIST_ID --paths "/*"',
  },
  {
    step: '03',
    title: 'Configure Secrets & Billing Alarm',
    summary: 'Store RDS credentials in AWS Secrets Manager and attach a CloudWatch billing alarm to cap dev spend.',
    command: 'aws secretsmanager put-secret-value --secret-id lighthouse/rds-creds --secret-string file://rds.json',
  },
  {
    step: '04',
    title: 'Automate Eval & Deploy in GitHub Actions',
    summary: 'Run unit tests, the 40-question RAG accuracy check, and CDK deployment on every merge to main.',
    command: 'git push origin main # triggers .github/workflows/deploy.yml',
  },
];

export const PRODUCTION_CODE_SNIPPETS: Record<
  'cdk' | 'ingest' | 'query' | 'cicd',
  { filename: string; subtitle: string; code: string }
> = {
  cdk: {
    filename: 'infra/lib/lighthouse-stack.ts',
    subtitle: 'AWS CDK (TypeScript) — S3, Cognito, pgvector RDS, Lambdas, API Gateway & DynamoDB',
    code: `import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as apigw from 'aws-cdk-lib/aws-apigateway';
import * as lambdaNode from 'aws-cdk-lib/aws-lambda-nodejs';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class LighthouseStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 1. Policy document bucket (private, encrypted)
    const policyBucket = new s3.Bucket(this, 'PolicyBucket', {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      versioned: true,
    });

    // 2. Cognito User Pool with employee & admin groups
    const userPool = new cognito.UserPool(this, 'LighthouseUsers', {
      selfSignUpEnabled: false,
      signInAliases: { email: true },
    });
    new cognito.CfnUserPoolGroup(this, 'AdminGroup', {
      userPoolId: userPool.userPoolId,
      groupName: 'admin',
    });
    new cognito.CfnUserPoolGroup(this, 'EmployeeGroup', {
      userPoolId: userPool.userPoolId,
      groupName: 'employee',
    });

    // 3. Query & Feedback Analytics table
    const queryLogsTable = new dynamodb.Table(this, 'QueryLogs', {
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
    });

    // 4. Ingestion Lambda triggered on S3 upload
    const ingestFn = new lambdaNode.NodejsFunction(this, 'IngestFn', {
      entry: 'lambda/ingest.ts',
      timeout: cdk.Duration.seconds(60),
      environment: {
        BUCKET_NAME: policyBucket.bucketName,
        DB_SECRET_ARN: process.env.DB_SECRET_ARN ?? '',
      },
    });
    policyBucket.grantRead(ingestFn);
    policyBucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(ingestFn)
    );

    // 5. Retrieval & Grounded Answer Lambda
    const queryFn = new lambdaNode.NodejsFunction(this, 'QueryFn', {
      entry: 'lambda/query.ts',
      timeout: cdk.Duration.seconds(30),
      environment: {
        LOGS_TABLE: queryLogsTable.tableName,
        SIMILARITY_THRESHOLD: '0.62',
      },
    });
    queryLogsTable.grantWriteData(queryFn);

    const bedrockPolicy = new iam.PolicyStatement({
      actions: ['bedrock:InvokeModel'],
      resources: ['arn:aws:bedrock:*::foundation-model/*'],
    });
    ingestFn.addToRolePolicy(bedrockPolicy);
    queryFn.addToRolePolicy(bedrockPolicy);

    // 6. Cognito-protected API Gateway
    const api = new apigw.RestApi(this, 'LighthouseApi');
    const authorizer = new apigw.CognitoUserPoolsAuthorizer(this, 'Auth', {
      cognitoUserPools: [userPool],
    });
    api.root.addResource('ask').addMethod(
      'POST',
      new apigw.LambdaIntegration(queryFn),
      { authorizer, authorizationType: apigw.AuthorizationType.COGNITO }
    );
  }
}`,
  },
  ingest: {
    filename: 'lambda/ingest.ts',
    subtitle: 'S3 ObjectCreated Handler — Parse, Semantic Chunk, Bedrock Embed & Upsert to pgvector',
    code: `import { S3Event } from 'aws-lambda';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { Client } from 'pg';

const s3 = new S3Client({});
const bedrock = new BedrockRuntimeClient({});

export const handler = async (event: S3Event) => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();

  try {
    for (const record of event.Records) {
      const bucket = record.s3.bucket.name;
      const key = decodeURIComponent(record.s3.object.key.replace(/\\+/g, ' '));
      const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      const rawText = await res.Body!.transformToString('utf-8');

      // Split into ~500-token markdown section chunks
      const chunks = splitMarkdownSections(rawText, 720);

      await db.query('DELETE FROM policy_chunks WHERE file_key = $1', [key]);

      for (const [idx, chunk] of chunks.entries()) {
        const embedRes = await bedrock.send(new InvokeModelCommand({
          modelId: 'amazon.titan-embed-text-v2:0',
          body: JSON.stringify({ inputText: chunk.content }),
        }));
        const { embedding } = JSON.parse(new TextDecoder().decode(embedRes.body));

        await db.query(
          \`INSERT INTO policy_chunks (file_key, section, chunk_idx, content, embedding)
           VALUES ($1, $2, $3, $4, $5::vector)\`,
          [key, chunk.section, idx + 1, chunk.content, JSON.stringify(embedding)]
        );
      }
    }
  } finally {
    await db.end();
  }
};`,
  },
  query: {
    filename: 'lambda/query.ts',
    subtitle: 'Retrieval & Cited Answer API — pgvector Cosine Search, Bedrock LLM & DynamoDB Logging',
    code: `import { APIGatewayProxyHandler } from 'aws-lambda';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';
import { Client } from 'pg';

const bedrock = new BedrockRuntimeClient({});
const ddb = new DynamoDBClient({});

export const handler: APIGatewayProxyHandler = async (event) => {
  const { question } = JSON.parse(event.body ?? '{}');
  const threshold = Number(process.env.SIMILARITY_THRESHOLD ?? '0.62');

  // 1. Embed user question
  const embRes = await bedrock.send(new InvokeModelCommand({
    modelId: 'amazon.titan-embed-text-v2:0',
    body: JSON.stringify({ inputText: question }),
  }));
  const { embedding } = JSON.parse(new TextDecoder().decode(embRes.body));

  // 2. Top-4 pgvector cosine similarity search
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const { rows } = await db.query(
    \`SELECT id, file_key, section, content,
            1 - (embedding <=> $1::vector) AS similarity
     FROM policy_chunks
     ORDER BY embedding <=> $1::vector
     LIMIT 4\`,
    [JSON.stringify(embedding)]
  );
  await db.end();

  const matches = rows.filter((r) => r.similarity >= threshold);
  if (matches.length === 0) {
    await logQuery(question, false, []);
    return {
      statusCode: 200,
      body: JSON.stringify({
        answered: false,
        answer: 'No matching policy document covers this question. Logged as a knowledge gap.',
        citations: [],
      }),
    };
  }

  // 3. Strictly grounded LLM synthesis with mandatory chunk citations
  const answer = await synthesizeCitedAnswer(question, matches);
  await logQuery(question, answer.answered, answer.citations);
  return { statusCode: 200, body: JSON.stringify(answer) };
};`,
  },
  cicd: {
    filename: '.github/workflows/deploy.yml',
    subtitle: 'GitHub Actions CI/CD — Typecheck, 40-Question RAG Evaluation Suite & AWS Deploy',
    code: `name: Lighthouse CI/CD

on:
  push:
    branches: [main]

permissions:
  id-token: write
  contents: read

jobs:
  evaluate-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }

      - run: npm ci
      - run: npm run lint && npm run typecheck
      - name: Run 40-question RAG accuracy & refusal eval
        run: npm run eval:rag -- --min-accuracy=0.90 --min-refusal=0.95

      - name: Configure AWS OIDC credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ secrets.AWS_DEPLOY_ROLE_ARN }}
          aws-region: us-east-1

      - name: Deploy CDK Infrastructure
        working-directory: infra
        run: npx cdk deploy LighthouseStack --require-approval never

      - name: Build & Sync SPA to S3 + Invalidate CloudFront
        run: |
          npm run build
          aws s3 sync dist/ s3://\${{ secrets.FRONTEND_BUCKET }} --delete
          aws cloudfront create-invalidation \\
            --distribution-id \${{ secrets.CF_DISTRIBUTION_ID }} \\
            --paths "/*"`,
  },
};
