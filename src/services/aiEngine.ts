import type { AIConsentSettings } from '../types/team';
import type { TaskPriority } from '../types/task';

export interface ExtractedTaskCandidate {
  title: string;
  priority: TaskPriority;
  sheetHint?: string;
}

export interface DocumentDiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

export function classifyDocumentText(filename: string, text: string): {
  category: string;
  confidence: number;
  tags: string[];
} {
  const lower = `${filename} ${text}`.toLowerCase();
  if (/(sheet|scale|rev|elevation|floor plan|structural|mep|hvac|a-101|s-201)/.test(lower)) {
    return { category: 'Engineering Blueprint / Drawing', confidence: 0.94, tags: ['AEC', 'Drawing', 'CAD'] };
  }
  if (/(agreement|hereby|clause|indemnify|termination|confidential|party)/.test(lower)) {
    return { category: 'Legal Contract / Agreement', confidence: 0.91, tags: ['Contract', 'Legal'] };
  }
  if (/(budget|invoice|total|revenue|balance|xlsx|csv|quarter)/.test(lower)) {
    return { category: 'Financial / Tabular Report', confidence: 0.89, tags: ['Finance', 'Spreadsheet'] };
  }
  if (/(specification|compliance|requirement|architecture|milestone)/.test(lower)) {
    return { category: 'Technical Specification', confidence: 0.9, tags: ['Spec', 'Engineering'] };
  }
  return { category: 'General Productivity Document', confidence: 0.78, tags: ['Document'] };
}

export function localSummarizeText(pagesText: string[], maxSentences = 5): string {
  const joined = pagesText.join(' ').replace(/\s+/g, ' ').trim();
  if (!joined) return 'No extractable text found. Run OCR first for scanned documents.';
  const sentences = joined.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  if (sentences.length <= maxSentences) return sentences.join(' ');

  const freq = new Map<string, number>();
  const words = joined.toLowerCase().match(/[a-z0-9]{4,}/g) || [];
  for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);

  const scored = sentences.map((s, idx) => {
    const sWords = s.toLowerCase().match(/[a-z0-9]{4,}/g) || [];
    const score =
      sWords.reduce((acc, w) => acc + (freq.get(w) || 0), 0) / Math.max(1, sWords.length);
    return { s, idx, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx)
    .map((item) => `• ${item.s}`)
    .join('\n');
}

export function localGroundedQA(
  question: string,
  pagesText: string[]
): { answer: string; citations: { page: number; excerpt: string }[] } {
  const qTerms = (question.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(
    (t) => !['what', 'where', 'when', 'which', 'that', 'this', 'with', 'from', 'have'].includes(t)
  );
  if (qTerms.length === 0) {
    return { answer: 'Ask a specific question using keywords from the document.', citations: [] };
  }

  const hits: { page: number; excerpt: string; score: number }[] = [];
  pagesText.forEach((pageText, idx) => {
    const sentences = pageText.split(/(?<=[.!?])\s+|\n+/);
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      let score = 0;
      for (const term of qTerms) {
        if (lower.includes(term)) score += 1;
      }
      if (score > 0 && sentence.trim().length > 10) {
        hits.push({ page: idx + 1, excerpt: sentence.trim(), score });
      }
    }
  });

  hits.sort((a, b) => b.score - a.score);
  const top = hits.slice(0, 4);
  if (top.length === 0) {
    return {
      answer: `No direct match found locally for "${question}". Try running OCR or enabling an external AI provider in Settings.`,
      citations: [],
    };
  }

  return {
    answer: top.map((h) => `[Page ${h.page}] ${h.excerpt}`).join('\n\n'),
    citations: top.map((h) => ({ page: h.page, excerpt: h.excerpt })),
  };
}

export function extractTasksFromDocumentText(pagesText: string[]): ExtractedTaskCandidate[] {
  const candidates: ExtractedTaskCandidate[] = [];
  const actionRegex = /\b(verify|check|complete|export|calibrate|resolve|inspect|update|install|review|confirm)\b/i;

  pagesText.forEach((txt) => {
    const lines = txt.split(/\n|(?<=[.!?])\s+/);
    for (const raw of lines) {
      const line = raw.trim().replace(/^[-•*]\s*/, '');
      if (line.length > 14 && line.length < 180 && actionRegex.test(line)) {
        const sheetMatch = line.match(/\b([ASMPECFL]{1,3}-\d{2,4})\b/i);
        const priority: TaskPriority = /critical|urgent|immediately|safety|conflict/i.test(line)
          ? 'critical'
          : /verify|before|milestone|clash/i.test(line)
          ? 'high'
          : 'medium';
        candidates.push({
          title: line,
          priority,
          sheetHint: sheetMatch?.[1],
        });
      }
    }
  });
  return candidates.slice(0, 12);
}

export function compareDocumentTexts(textA: string, textB: string): DocumentDiffLine[] {
  const linesA = textA.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const linesB = textB.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const setA = new Set(linesA);
  const setB = new Set(linesB);
  const diff: DocumentDiffLine[] = [];

  for (const a of linesA) {
    if (setB.has(a)) diff.push({ type: 'same', text: a });
    else diff.push({ type: 'removed', text: a });
  }
  for (const b of linesB) {
    if (!setA.has(b)) diff.push({ type: 'added', text: b });
  }
  return diff;
}

export function localGrammarAndRewrite(
  input: string,
  mode: 'grammar' | 'concise' | 'formal'
): string {
  let out = input.trim().replace(/\s+/g, ' ');
  if (!out) return '';
  out = out.charAt(0).toUpperCase() + out.slice(1);
  if (!/[.!?]$/.test(out)) out += '.';
  out = out
    .replace(/\bi\b/g, 'I')
    .replace(/\bteh\b/gi, 'the')
    .replace(/\brecieve\b/gi, 'receive')
    .replace(/\bseperate\b/gi, 'separate')
    .replace(/\boccured\b/gi, 'occurred');
  if (mode === 'formal') {
    out = out.replace(/\bcan't\b/gi, 'cannot').replace(/\bwon't\b/gi, 'will not').replace(/\bASAP\b/g, 'at your earliest convenience');
  } else if (mode === 'concise') {
    out = out.replace(/\bin order to\b/gi, 'to').replace(/\bdue to the fact that\b/gi, 'because');
  }
  return out;
}

export async function runExternalAIAssist(
  prompt: string,
  contextText: string,
  settings: AIConsentSettings
): Promise<string> {
  if (!settings.externalConsentGranted) {
    throw new Error('Explicit user consent is required before sending document text to an external AI provider.');
  }
  if (!settings.apiKey.trim()) {
    throw new Error('No external API key configured. Using privacy-safe local processing instead.');
  }

  if (settings.provider === 'gemini_api') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      settings.model || 'gemini-2.5-flash'
    )}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${prompt}\n\nDocument Context:\n${contextText.slice(0, 12000)}` }] }],
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error (${res.status})`);
    const json = await res.json();
    return json?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
  }

  const baseUrl = settings.apiBaseUrl.replace(/\/$/, '') || 'https://api.openai.com/v1';
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are Warm Paper AI. Cite exact page numbers from context.' },
        { role: 'user', content: `${prompt}\n\nDocument Context:\n${contextText.slice(0, 12000)}` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`AI endpoint error (${res.status})`);
  const json = await res.json();
  return json?.choices?.[0]?.message?.content || 'No response generated.';
}
