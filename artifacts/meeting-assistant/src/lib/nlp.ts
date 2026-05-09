import type { TranscriptSegment, ActionItem } from "@/types";
import { generateId } from "./storage";

const ACTION_PATTERNS = [
  /\byou\s+should\b/i,
  /\byou\s+need\s+to\b/i,
  /\bcan\s+you\b/i,
  /\bplease\s+(?:do|send|check|review|update|follow|make|create|write|schedule|prepare|look)\b/i,
  /\byour\s+(?:action|task|job|responsibility)\b/i,
  /\baction\s+item\s+for\s+you\b/i,
  /\byou\s+will\s+(?:be|need|have|do|make|send|review|handle)\b/i,
  /\byou(?:'re|\s+are)\s+responsible\b/i,
  /\bi\s+need\s+you\s+to\b/i,
  /\bfollow\s+up\s+(?:with|on)\b/i,
  /\byou\s+(?:must|have\s+to)\b/i,
  /\bplease\s+(?:confirm|let\s+us\s+know|get\s+back)\b/i,
  /\bwe\s+need\s+you\s+to\b/i,
  /\bremember\s+to\b/i,
  /\bdon't\s+forget\s+to\b/i,
];

const ADDRESSED_TO_ME_PATTERNS = [
  ...ACTION_PATTERNS,
  /\byou\b/i,
  /\byour\b/i,
];

export function isAddressedToMe(text: string): boolean {
  return ACTION_PATTERNS.some((p) => p.test(text));
}

export function isLikelyActionItem(text: string): boolean {
  return ACTION_PATTERNS.some((p) => p.test(text));
}

export function extractActionItems(
  segments: TranscriptSegment[],
  meetingId: string
): ActionItem[] {
  const items: ActionItem[] = [];

  for (const seg of segments) {
    if (!seg.isFinal) continue;
    const sentences = seg.text
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10);

    for (const sentence of sentences) {
      if (isLikelyActionItem(sentence)) {
        const alreadyExists = items.some(
          (i) => similarity(i.text, sentence) > 0.75
        );
        if (!alreadyExists) {
          items.push({
            id: generateId(),
            meetingId,
            text: capitalizeFirst(sentence),
            completed: false,
            createdAt: seg.timestamp,
          });
        }
      }
    }
  }

  return items;
}

function similarity(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/));
  const wordsB = new Set(b.toLowerCase().split(/\s+/));
  const intersection = new Set([...wordsA].filter((w) => wordsB.has(w)));
  const union = new Set([...wordsA, ...wordsB]);
  return union.size === 0 ? 0 : intersection.size / union.size;
}

function capitalizeFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function generateSummary(segments: TranscriptSegment[]): {
  summary: string;
  keyPoints: string[];
} {
  const finalSegments = segments.filter((s) => s.isFinal && s.text.trim().length > 0);

  if (finalSegments.length === 0) {
    return { summary: "No transcript available.", keyPoints: [] };
  }

  const allText = finalSegments.map((s) => s.text).join(" ");
  const sentences = allText
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  if (sentences.length === 0) {
    return { summary: allText.slice(0, 300), keyPoints: [] };
  }

  const wordFreq: Record<string, number> = {};
  const STOP_WORDS = new Set([
    "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "shall", "can", "need", "dare", "ought",
    "used", "to", "of", "in", "on", "at", "by", "for", "with", "from",
    "up", "about", "into", "through", "during", "before", "after", "above",
    "below", "between", "out", "off", "over", "under", "again", "further",
    "then", "once", "i", "me", "my", "myself", "we", "our", "ours",
    "ourselves", "you", "your", "yours", "yourself", "yourselves", "he",
    "him", "his", "himself", "she", "her", "hers", "herself", "it", "its",
    "itself", "they", "them", "their", "theirs", "themselves", "what",
    "which", "who", "whom", "this", "that", "these", "those", "am", "and",
    "but", "or", "nor", "so", "yet", "both", "either", "neither", "not",
    "only", "own", "same", "than", "too", "very", "just", "because", "as",
    "until", "while", "although", "though", "since", "unless", "however",
    "therefore", "also", "even", "if", "when", "where", "how", "all",
    "each", "every", "few", "more", "most", "other", "some", "such", "no",
    "nor", "any", "many", "much", "let", "going", "go", "get",
  ]);

  for (const sentence of sentences) {
    const words = sentence.toLowerCase().split(/\s+/);
    for (const word of words) {
      const clean = word.replace(/[^a-z]/g, "");
      if (clean.length > 3 && !STOP_WORDS.has(clean)) {
        wordFreq[clean] = (wordFreq[clean] ?? 0) + 1;
      }
    }
  }

  const scoredSentences = sentences.map((sentence) => {
    const words = sentence.toLowerCase().split(/\s+/);
    let score = 0;
    for (const word of words) {
      const clean = word.replace(/[^a-z]/g, "");
      score += wordFreq[clean] ?? 0;
    }
    return { sentence, score: score / Math.max(words.length, 1) };
  });

  scoredSentences.sort((a, b) => b.score - a.score);

  const topSentences = scoredSentences.slice(0, Math.min(5, sentences.length));
  const keyPoints = topSentences.map((s) => capitalizeFirst(s.sentence));

  const summaryLength = Math.min(3, sentences.length);
  const summaryParts = scoredSentences
    .slice(0, summaryLength)
    .sort((a, b) => sentences.indexOf(a.sentence) - sentences.indexOf(b.sentence))
    .map((s) => capitalizeFirst(s.sentence));

  const summary =
    summaryParts.join(". ") + (summaryParts.length > 0 ? "." : "");

  return { summary, keyPoints: keyPoints.slice(0, 5) };
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}
