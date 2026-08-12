import Anthropic from "@anthropic-ai/sdk";
import type { Product, ParsedRfqLine, MatchType } from "./types.js";

const STOPWORDS = new Set(["the", "a", "an", "of", "for", "with", "and", "or", "in", "on", "to", "x"]);

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9.\s]/g, " ").replace(/\s+/g, " ").trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function productCorpus(p: Product): string {
  return `${p.name} ${p.description} ${p.category} ${p.keywords}`;
}

/** Token-overlap (Jaccard-ish) similarity scaled to 0-100, with a substring bonus. */
function heuristicScore(lineText: string, product: Product): number {
  const lineTokens = new Set(tokenize(lineText));
  const prodTokens = new Set(tokenize(productCorpus(product)));
  if (lineTokens.size === 0 || prodTokens.size === 0) return 0;

  let overlap = 0;
  for (const t of lineTokens) if (prodTokens.has(t)) overlap++;
  const union = new Set([...lineTokens, ...prodTokens]).size;
  const jaccard = overlap / union;

  const normLine = normalize(lineText);
  const normName = normalize(product.name);
  const substringBonus = normLine.includes(normName) || normName.includes(normLine) ? 0.25 : 0;

  const score = Math.min(1, jaccard * 1.8 + substringBonus);
  return Math.round(score * 100);
}

export interface MatchResult {
  matchedProductId: string | null;
  matchType: MatchType;
  confidence: number;
  explanation: string;
}

const UNMATCHED_THRESHOLD = 15;

function topHeuristicCandidates(lineText: string, catalog: Product[], n = 5) {
  return catalog
    .map((p) => ({ product: p, score: heuristicScore(lineText, p) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}

function heuristicExplanation(lineText: string, product: Product, score: number): string {
  const lineTokens = new Set(tokenize(lineText));
  const prodTokens = new Set(tokenize(productCorpus(product)));
  const shared = [...lineTokens].filter((t) => prodTokens.has(t));
  if (shared.length === 0) {
    return `Weak match: no shared keywords with "${product.name}".`;
  }
  return `Matched on shared terms (${shared.join(", ")}) with "${product.name}". Heuristic token-overlap confidence.`;
}

let anthropicClient: Anthropic | null = null;
function getAnthropicClient(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!anthropicClient) anthropicClient = new Anthropic();
  return anthropicClient;
}

async function aiMatch(
  lineText: string,
  quantity: number,
  candidates: { product: Product; score: number }[]
): Promise<MatchResult | null> {
  const client = getAnthropicClient();
  if (!client) return null;

  const candidateList = candidates
    .map(
      (c, i) =>
        `${i + 1}. SKU=${c.product.sku} | ${c.product.name} | ${c.product.description} | category=${c.product.category} | uom=${c.product.uom}`
    )
    .join("\n");

  const prompt = `You are matching a line item from a customer's request-for-quote (RFQ) spreadsheet to a product catalog.

RFQ line item: "${lineText}" (quantity: ${quantity})

Candidate catalog products:
${candidateList}

Pick the single best-matching candidate by number, or say "none" if none of them plausibly match. Respond with ONLY a JSON object, no other text, in this exact shape:
{"candidateNumber": <number or null>, "confidence": <integer 1-100>, "explanation": "<one sentence explaining the match or why nothing matched>"}`;

  try {
    const response = await client.messages.create({
      model: "claude-3-5-haiku-latest",
      max_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    });
    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") return null;
    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as {
      candidateNumber: number | null;
      confidence: number;
      explanation: string;
    };
    if (!parsed.candidateNumber || parsed.candidateNumber < 1 || parsed.candidateNumber > candidates.length) {
      return {
        matchedProductId: null,
        matchType: "ai",
        confidence: 0,
        explanation: parsed.explanation || "AI found no plausible match in the catalog.",
      };
    }
    const chosen = candidates[parsed.candidateNumber - 1].product;
    return {
      matchedProductId: chosen.id,
      matchType: "ai",
      confidence: Math.max(1, Math.min(100, Math.round(parsed.confidence))),
      explanation: parsed.explanation,
    };
  } catch (err) {
    console.error("AI matching failed, falling back to heuristic:", err);
    return null;
  }
}

/**
 * Matches a parsed RFQ line to the product catalog.
 * Order of precedence: exact SKU -> exact name -> AI inference (if configured) -> heuristic scoring -> unmatched.
 */
export async function matchLine(line: ParsedRfqLine, catalog: Product[]): Promise<MatchResult> {
  if (line.rawSku) {
    const skuNorm = line.rawSku.trim().toLowerCase();
    const exact = catalog.find((p) => p.sku.toLowerCase() === skuNorm);
    if (exact) {
      return {
        matchedProductId: exact.id,
        matchType: "exact_sku",
        confidence: 100,
        explanation: `Exact SKU match on "${exact.sku}".`,
      };
    }
  }

  const normLine = normalize(line.text);
  const exactName = catalog.find((p) => normalize(p.name) === normLine);
  if (exactName) {
    return {
      matchedProductId: exactName.id,
      matchType: "exact_name",
      confidence: 100,
      explanation: `Exact product name match on "${exactName.name}".`,
    };
  }

  const candidates = topHeuristicCandidates(line.text, catalog, 5).filter((c) => c.score > 0);
  if (candidates.length === 0) {
    return { matchedProductId: null, matchType: "unmatched", confidence: 0, explanation: "No catalog terms overlap with this line item." };
  }

  const ai = await aiMatch(line.text, line.quantity, candidates);
  if (ai) return ai;

  const best = candidates[0];
  if (best.score < UNMATCHED_THRESHOLD) {
    return { matchedProductId: null, matchType: "unmatched", confidence: best.score, explanation: "Best candidate fell below the confidence threshold; needs manual review." };
  }
  return {
    matchedProductId: best.product.id,
    matchType: "heuristic",
    confidence: best.score,
    explanation: heuristicExplanation(line.text, best.product, best.score),
  };
}
