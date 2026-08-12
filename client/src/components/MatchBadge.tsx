import type { MatchType } from "../types";

const LABELS: Record<MatchType, string> = {
  exact_sku: "Exact SKU",
  exact_name: "Exact match",
  ai: "AI match",
  heuristic: "Heuristic match",
  manual: "Manual",
  unmatched: "Unmatched",
};

function badgeClass(matchType: MatchType, confidence: number): string {
  if (matchType === "exact_sku" || matchType === "exact_name") return "exact";
  if (matchType === "manual") return "manual";
  if (matchType === "unmatched") return "low";
  if (confidence >= 80) return "high";
  if (confidence >= 50) return "medium";
  return "low";
}

export default function MatchBadge({
  matchType,
  confidence,
  explanation,
}: {
  matchType: MatchType;
  confidence: number;
  explanation: string;
}) {
  const cls = badgeClass(matchType, confidence);
  const label = matchType === "manual" ? LABELS.manual : matchType === "unmatched" ? LABELS.unmatched : `${LABELS[matchType]} · ${confidence}%`;
  return (
    <span className={`match-badge ${cls}`} title={explanation}>
      {label}
    </span>
  );
}
