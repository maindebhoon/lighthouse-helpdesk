export type ActiveScreen = 'home' | 'ask' | 'documents' | 'analytics' | 'aws';

export type UserRole = 'admin' | 'employee';

export type RetrievalMode = 'embeddings' | 'keyword';

export type PolicyCategory = 'HR & Leave' | 'IT & Security' | 'Finance & Travel' | 'Workplace & Remote' | 'General';

export interface DocumentChunk {
  id: string;
  docId: string;
  docTitle: string;
  fileName: string;
  category: PolicyCategory;
  sectionTitle: string;
  chunkIndex: number;
  content: string;
  wordCount: number;
}

export interface PolicyDocument {
  id: string;
  title: string;
  fileName: string;
  category: PolicyCategory;
  uploadedAt: string;
  uploadedBy: string;
  content: string;
  chunks: DocumentChunk[];
}

export interface CitationResult {
  chunkId: string;
  docId: string;
  docTitle: string;
  fileName: string;
  sectionTitle: string;
  chunkIndex: number;
  excerpt: string;
  content: string;
  score: number;
}

export interface QueryLogEntry {
  id: string;
  question: string;
  answer: string;
  answered: boolean;
  citations: CitationResult[];
  helpful: 'yes' | 'no' | null;
  retrievalMode: RetrievalMode;
  latencyMs: number;
  timestamp: string;
  askedByRole: UserRole;
  gapResolved?: boolean;
}

export interface AskApiResponse {
  answered: boolean;
  answer: string;
  citations: CitationResult[];
  retrievalMode: RetrievalMode;
  latencyMs: number;
  topScore: number;
  modelUsed: string;
}
