'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FileText,
  Lock,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { chunkDocument, deriveTitleFromFileName, inferCategory } from '@/lib/chunker';
import type { PolicyCategory, PolicyDocument, UserRole } from '@/lib/types';

interface DocumentsWorkspaceProps {
  documents: PolicyDocument[];
  role: UserRole;
  draftGapTopic: string | null;
  onClearDraftGap: () => void;
  onAddDocument: (doc: PolicyDocument) => void;
  onRemoveDocument: (docId: string) => void;
  onSwitchToAdmin: () => void;
}

const CATEGORIES: ('All' | PolicyCategory)[] = [
  'All',
  'HR & Leave',
  'IT & Security',
  'Finance & Travel',
  'Workplace & Remote',
  'General',
];

export default function DocumentsWorkspace({
  documents,
  role,
  draftGapTopic,
  onClearDraftGap,
  onAddDocument,
  onRemoveDocument,
  onSwitchToAdmin,
}: DocumentsWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | PolicyCategory>('All');
  const [expandedDocId, setExpandedDocId] = useState<string | null>(documents[0]?.id ?? null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Create / Paste Policy Modal state (initialized directly from draftGapTopic when jumping from Analytics)
  const initialCleanTopic = draftGapTopic ? draftGapTopic.replace(/\?+$/, '').trim() : '';
  const [showCreateModal, setShowCreateModal] = useState(Boolean(draftGapTopic));
  const [draftTitle, setDraftTitle] = useState(
    initialCleanTopic ? `Policy Addendum — ${initialCleanTopic.slice(0, 48)}` : ''
  );
  const [draftCategory, setDraftCategory] = useState<PolicyCategory>(
    initialCleanTopic ? inferCategory(initialCleanTopic, initialCleanTopic) : 'HR & Leave'
  );
  const [draftContent, setDraftContent] = useState(
    draftGapTopic
      ? `# ${initialCleanTopic}\n\nWrite the official company policy answering: "${draftGapTopic}".\n\n# Eligibility & Approval\nState who qualifies, any limits or dollar caps, and where employees should submit requests.`
      : ''
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (draftGapTopic) {
      onClearDraftGap();
    }
  }, [draftGapTopic, onClearDraftGap]);

  const totalChunks = documents.reduce((sum, doc) => sum + doc.chunks.length, 0);

  const filteredDocs = documents.filter((doc) => {
    const matchesCat = activeCategory === 'All' || doc.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      doc.title.toLowerCase().includes(q) ||
      doc.fileName.toLowerCase().includes(q) ||
      doc.content.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const ingestFile = async (file: File) => {
    setUploadError(null);
    setUploadNotice(null);

    if (!/\.(txt|md)$/i.test(file.name)) {
      setUploadError(`"${file.name}" is not supported. Please upload .txt or .md policy files.`);
      return;
    }

    const content = (await file.text()).trim();
    if (!content) {
      setUploadError(`"${file.name}" is empty.`);
      return;
    }

    const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const title = deriveTitleFromFileName(file.name);
    const category = inferCategory(file.name, content);
    const chunks = chunkDocument({
      docId,
      docTitle: title,
      fileName: file.name,
      category,
      content,
    });

    const newDoc: PolicyDocument = {
      id: docId,
      title,
      fileName: file.name,
      category,
      uploadedAt: new Date().toISOString().slice(0, 10),
      uploadedBy: 'Admin Upload',
      content,
      chunks,
    };

    onAddDocument(newDoc);
    setExpandedDocId(newDoc.id);
    setUploadNotice(
      `Indexed "${newDoc.title}" into ${chunks.length} searchable ${
        chunks.length === 1 ? 'chunk' : 'chunks'
      }. Ready immediately in Ask.`
    );
  };

  const handleFileList = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (role !== 'admin') {
      setUploadError('Only Admin role users can upload new policy documents.');
      return;
    }
    for (const file of Array.from(files)) {
      await ingestFile(file);
    }
  };

  const handleCreateManualDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const content = draftContent.trim();
    if (!title || !content) return;

    const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const fileName =
      title
        .replace(/[^a-zA-Z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '_') + '.md';

    const chunks = chunkDocument({
      docId,
      docTitle: title,
      fileName,
      category: draftCategory,
      content,
    });

    const newDoc: PolicyDocument = {
      id: docId,
      title,
      fileName,
      category: draftCategory,
      uploadedAt: new Date().toISOString().slice(0, 10),
      uploadedBy: 'Admin Draft',
      content,
      chunks,
    };

    onAddDocument(newDoc);
    setExpandedDocId(newDoc.id);
    setShowCreateModal(false);
    setDraftTitle('');
    setDraftContent('');
    setUploadNotice(
      `Published "${newDoc.title}" (${chunks.length} chunks). Immediately searchable in Ask.`
    );
  };

  return (
    <div className="w-full max-w-[1060px] mx-auto flex flex-col gap-5 pb-10">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="font-display text-white text-[clamp(26px,3.6vw,44px)] leading-[1.08] tracking-[-0.04em]">
            Policy Knowledge Base
          </h1>
          <p className="text-sm text-[#b8b8bc] mt-2">
            {documents.length} documents · {totalChunks} semantic chunks indexed · Upload{' '}
            <code className="font-mono-code text-white/90">.txt</code> or{' '}
            <code className="font-mono-code text-white/90">.md</code> files for instant search.
          </p>
        </div>

        {role === 'admin' ? (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="h-10 px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-medium text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Write Policy</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-4 rounded-full bg-white text-black text-xs font-semibold inline-flex items-center gap-2 hover:bg-white/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .txt / .md</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-xs text-[#b8b8bc] bg-white/[0.06] border border-white/12 rounded-full px-4 py-2 shrink-0">
            <Lock className="w-3.5 h-3.5 text-white/70" />
            <span>Employee view (read-only)</span>
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="text-white font-medium underline underline-offset-4 cursor-pointer"
            >
              Switch to Admin
            </button>
          </div>
        )}
      </div>

      {/* Drag & Drop Upload Zone (Admin) */}
      {role === 'admin' && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFileList(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`lh-surface rounded-2xl p-6 border-dashed text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-white bg-white/[0.12]'
              : 'border-white/20 hover:border-white/35'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFileList(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-sm">
            <Upload className="w-4 h-4 text-white/80 shrink-0" />
            <span className="text-white/90 font-medium">
              Drop .txt or .md policy files here, or click to browse
            </span>
            <span className="text-xs text-[#8e8e8e]">
              Auto-split by Markdown sections into ~720-char chunks
            </span>
          </div>
        </div>
      )}

      {uploadNotice && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-4 py-3 text-xs text-emerald-100 flex items-center justify-between gap-3">
          <span>{uploadNotice}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            className="text-emerald-200/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {uploadError && (
        <div className="rounded-xl bg-red-500/10 border border-red-400/30 px-4 py-3 text-xs text-red-100 flex items-center justify-between gap-3">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-red-200/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#18181b] border border-white/10 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat
                  ? 'bg-white text-black'
                  : 'text-[#a1a1aa] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[230px]">
          <Search className="w-3.5 h-3.5 text-[#8e8e8e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter documents or chunk text..."
            aria-label="Filter policy documents"
            className="w-full h-9 pl-9 pr-3 rounded-full bg-[#18181b] border border-white/12 text-xs text-white placeholder:text-[#78787f] focus:outline-none focus:border-white/35"
          />
        </div>
      </div>

      {/* Document List with Expandable Chunks */}
      {filteredDocs.length === 0 ? (
        <div className="lh-surface rounded-2xl p-10 text-center flex flex-col items-center gap-2">
          <FileText className="w-6 h-6 text-[#6e6e77]" />
          <p className="text-sm font-medium text-white">No matching policy documents</p>
          <p className="text-xs text-[#8e8e8e]">
            Clear your search filter or upload a new .txt / .md document above.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredDocs.map((doc) => {
            const isExpanded = expandedDocId === doc.id;
            return (
              <div key={doc.id} className="lh-surface rounded-2xl overflow-hidden">
                <div className="px-5 py-4 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="mt-0.5 text-[#8e8e8e] shrink-0">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-white" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-white truncate">{doc.title}</h2>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8e8e8e] mt-1 tabular-nums">
                        <span className="font-mono-code text-[#b4b4bb]">{doc.fileName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-white/85">{doc.chunks.length} chunks</span>
                        <span aria-hidden="true">·</span>
                        <span>Updated {doc.uploadedAt}</span>
                      </div>
                    </div>
                  </button>

                  {role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => onRemoveDocument(doc.id)}
                      aria-label={`Remove ${doc.title}`}
                      className="h-9 px-3 rounded-lg text-xs text-[#9c9ca3] hover:text-red-300 hover:bg-red-500/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Remove</span>
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="border-t border-white/10 bg-black/35 px-5 py-4 divide-y divide-white/8">
                    {doc.chunks.map((chunk) => (
                      <div key={chunk.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                          <span className="font-medium text-white/95">
                            Chunk {chunk.chunkIndex}: {chunk.sectionTitle}
                          </span>
                          <span className="text-[#8e8e8e] tabular-nums">
                            {chunk.wordCount} words
                          </span>
                        </div>
                        <p className="text-xs text-[#c6c6cc] leading-relaxed whitespace-pre-wrap">
                          {chunk.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Write / Paste Policy Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateModal(false);
          }}
        >
          <form
            onSubmit={handleCreateManualDoc}
            className="w-full max-w-xl rounded-2xl bg-[#141416] border border-white/15 p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Create & Index Policy Document</h2>
                <p className="text-xs text-[#8e8e8e] mt-0.5">
                  Use Markdown headings (# Section) to control semantic chunk boundaries.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[#8e8e8e] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#b0b0b5] mb-1.5">Document Title</label>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="e.g. Tuition Reimbursement Policy"
                  className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder:text-[#6e6e77] focus:outline-none focus:border-white/40"
                />
              </div>
              <div>
                <label className="block text-xs text-[#b0b0b5] mb-1.5">Category</label>
                <select
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value as PolicyCategory)}
                  className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat} className="bg-[#141416] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#b0b0b5] mb-1.5">Policy Content (Markdown / Text)</label>
              <textarea
                required
                rows={8}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                placeholder={'# Overview\nWrite the policy details here...'}
                className="w-full p-3.5 rounded-xl bg-black/60 border border-white/15 text-sm text-white placeholder:text-[#6e6e77] focus:outline-none focus:border-white/40 font-mono-code leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="h-10 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 cursor-pointer"
              >
                Chunk & Publish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
