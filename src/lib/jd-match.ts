import { ROLE_KEYWORDS, TOPIC_KEYWORDS } from "./keywords";

export type Weight = "essential" | "important" | "nice";

export type TopicMatch = {
  slug: string;
  weight: Weight;
  score: number;
  /** the sentence from the job description that justified the topic */
  quote: string | null;
  /** matched keywords, for display */
  terms: string[];
  source: "text" | "role";
};

export type MatchResult = {
  topics: TopicMatch[];
  role: { name_he: string; score: number } | null;
};

type Section = "title" | "required" | "advantage" | "body";

const SECTION_WEIGHT: Record<Section, number> = { title: 3, required: 3, advantage: 0.5, body: 1 };

const REQUIRED_HEADER = /(requirements|qualifications|must have|what you.?ll need|you have|skills|דרישות|דרישות התפקיד|כישורים)/i;
const ADVANTAGE_HEADER = /(advantage|nice to have|preferred|bonus|plus|יתרון|יתרונות)/i;
const BODY_HEADER = /(about (us|the team|the role|the job)|responsibilities|what you.?ll do|תיאור התפקיד|אחריות|על החברה)/i;

const HEBREW = /[֐-׿]/;

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function keywordPattern(term: string): RegExp {
  if (HEBREW.test(term)) return new RegExp(escape(term), "i");
  // single-letter "C" must not be followed by ++ or #, and must stand alone
  if (term === "C") return /(^|[^A-Za-z0-9])C(?![+#A-Za-z0-9-])/;
  return new RegExp(`(^|[^A-Za-z0-9])${escape(term)}(?![A-Za-z0-9])`, term.length <= 4 && term === term.toUpperCase() ? "" : "i");
}

const compiled = (dict: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(dict).map(([k, terms]) => [k, terms.map((t) => ({ t, re: keywordPattern(t) }))]));

const TOPIC_RES = compiled(TOPIC_KEYWORDS);
const ROLE_RES = compiled(ROLE_KEYWORDS);

/** Split into lines/sentences and tag each with the section it belongs to. */
function segment(text: string): { text: string; section: Section }[] {
  const lines = text
    .replace(/\r/g, "")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: { text: string; section: Section }[] = [];
  let section: Section = "body";
  lines.forEach((line, i) => {
    const isHeader = line.length < 40 && line.split(/\s+/).length <= 5 && !/^[-*•·]/.test(line) && !/[.!?]$/.test(line);
    if (isHeader && ADVANTAGE_HEADER.test(line)) section = "advantage";
    else if (isHeader && REQUIRED_HEADER.test(line)) section = "required";
    else if (isHeader && BODY_HEADER.test(line)) section = "body";
    const lineSection: Section = i === 0 ? "title" : ADVANTAGE_HEADER.test(line) ? "advantage" : section;
    for (const sentence of line.split(/(?<=[.!?;])\s+|\s+[•·]\s+/)) {
      const s = sentence.replace(/^[-*•·\d.)\s]+/, "").trim();
      if (s) out.push({ text: s, section: lineSection });
    }
  });
  return out;
}

function weightFor(score: number): Weight {
  if (score >= 3) return "essential";
  if (score >= 1) return "important";
  return "nice";
}

export function matchJobDescription(
  text: string,
  roleTopics: Record<string, string[]> = {},
): MatchResult {
  const parts = segment(text);

  const found = new Map<string, { score: number; quote: string | null; best: number; terms: Set<string> }>();
  for (const part of parts) {
    const w = SECTION_WEIGHT[part.section];
    for (const [slug, res] of Object.entries(TOPIC_RES)) {
      const hits = res.filter(({ re }) => re.test(part.text)).map(({ t }) => t);
      if (hits.length === 0) continue;
      const cur = found.get(slug) ?? { score: 0, quote: null, best: -1, terms: new Set<string>() };
      cur.score += w; // one hit per sentence per topic
      hits.forEach((h) => cur.terms.add(h));
      if (w > cur.best) {
        cur.best = w;
        cur.quote = part.text.length > 180 ? part.text.slice(0, 177) + "…" : part.text;
      }
      found.set(slug, cur);
    }
  }

  // role detection
  let role: MatchResult["role"] = null;
  for (const [name_he, res] of Object.entries(ROLE_RES)) {
    let score = 0;
    for (const part of parts) if (res.some(({ re }) => re.test(part.text))) score += SECTION_WEIGHT[part.section];
    if (score > 0 && (!role || score > role.score)) role = { name_he, score };
  }

  const topics: TopicMatch[] = [...found.entries()].map(([slug, f]) => ({
    slug,
    weight: weightFor(f.score),
    score: f.score,
    quote: f.quote,
    terms: [...f.terms],
    source: "text" as const,
  }));

  // topics that are common for the detected role, even if not mentioned
  if (role) {
    for (const slug of roleTopics[role.name_he] ?? []) {
      if (!found.has(slug)) topics.push({ slug, weight: "nice", score: 0, quote: null, terms: [], source: "role" });
    }
  }

  // every interview needs the personal side
  if (!topics.some((t) => t.slug === "behavioral-prep")) {
    topics.push({ slug: "behavioral-prep", weight: "important", score: 0, quote: null, terms: [], source: "role" });
  }

  const order: Record<Weight, number> = { essential: 0, important: 1, nice: 2 };
  topics.sort((a, b) => order[a.weight] - order[b.weight] || b.score - a.score);
  return { topics, role };
}

// Common acronyms in job ads that are not study topics.
const NOT_TOPICS = new Set(
  ["BSC", "MSC", "PHD", "BA", "MA", "EE", "CE", "CS", "HR", "GPA", "USA", "US", "IL", "LTD", "INC", "TBD", "FAQ", "CV", "PM", "AM", "ASAP", "EOE", "R&D", "OK", "FTE", "WFH"].map((s) => s.toLowerCase()),
);

const KNOWN_TERMS = new Set(
  [...Object.values(TOPIC_KEYWORDS), ...Object.values(ROLE_KEYWORDS)].flat().map((t) => t.toLowerCase()),
);

/**
 * Technical-looking terms in a job description that no topic keyword covers:
 * acronyms (UVM, AXI), mixed case (PyTorch, SystemVerilog) and terms with digits (DDR5).
 * Admins see them as suggestions for new topics or keywords.
 */
export function unmatchedTerms(text: string): string[] {
  const found = new Map<string, string>();
  const re = /(^|[^A-Za-z0-9])([A-Za-z][A-Za-z0-9+#&./-]{1,29})(?![A-Za-z0-9])/g;
  for (const m of text.matchAll(re)) {
    // "GPUs" -> "GPU"
    const raw = m[2].replace(/[./-]+$/, "").replace(/^([A-Z]{2,})s$/, "$1");
    const lower = raw.toLowerCase();
    const acronym = /^[A-Z][A-Z0-9+#&]{1,7}$/.test(raw);
    const mixed = /[a-z][A-Z]/.test(raw) || /^[A-Z]{2,}[a-z]/.test(raw);
    const digits = /[A-Za-z]\d|\d[A-Za-z]/.test(raw);
    if (!(acronym || mixed || digits)) continue;
    if (NOT_TOPICS.has(lower) || KNOWN_TERMS.has(lower)) continue;
    if (!found.has(lower)) found.set(lower, raw);
  }
  return [...found.values()].slice(0, 20);
}
