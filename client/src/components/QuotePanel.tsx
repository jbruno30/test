import { useState } from "react";
import { api } from "../api";
import type { Product, Quote, QuoteStatus } from "../types";
import MatchBadge from "./MatchBadge";
import ProductPicker from "./ProductPicker";

interface Props {
  quote: Quote | null;
  onQuoteChange: (quote: Quote) => void;
  onStatusChange: (status: QuoteStatus) => void;
}

const STATUS_LABEL: Record<QuoteStatus, string> = { draft: "Draft", ready: "Ready", sent: "Sent" };

export default function QuotePanel({ quote, onQuoteChange, onStatusChange }: Props) {
  const [savingLineId, setSavingLineId] = useState<string | null>(null);

  if (!quote) {
    return (
      <section className="quote-panel">
        <div className="quote-empty">
          No draft quote yet. Upload an RFQ spreadsheet in the chat panel and a draft quote will appear here for review.
        </div>
      </section>
    );
  }

  async function patchLine(lineId: string, patch: Parameters<typeof api.updateQuoteLine>[2]) {
    setSavingLineId(lineId);
    try {
      const { quote: updated } = await api.updateQuoteLine(quote!.id, lineId, patch);
      onQuoteChange(updated);
    } finally {
      setSavingLineId(null);
    }
  }

  async function handleProductOverride(lineId: string, product: Product) {
    await patchLine(lineId, { matchedProductId: product.id });
  }

  async function handleRemoveLine(lineId: string) {
    const { quote: updated } = await api.deleteQuoteLine(quote!.id, lineId);
    onQuoteChange(updated);
  }

  async function handleAddLine(product: Product) {
    const { quote: updated } = await api.addQuoteLine(quote!.id, { matchedProductId: product.id, quantity: 1 });
    onQuoteChange(updated);
  }

  const needsReview = quote.lines.some((l) => l.matchType === "unmatched");

  return (
    <section className="quote-panel">
      <div className="quote-header">
        <div>
          <h2>Draft Quote</h2>
          <div className="meta">
            {quote.sourceFilename ? `From ${quote.sourceFilename} · ` : ""}
            {quote.lines.length} line item{quote.lines.length === 1 ? "" : "s"} ·{" "}
            <span className={`status-pill status-${quote.status}`}>{STATUS_LABEL[quote.status]}</span>
          </div>
        </div>
        <div className="quote-actions">
          {quote.status !== "draft" && (
            <button className="btn" onClick={() => onStatusChange("draft")}>
              Back to draft
            </button>
          )}
          {quote.status === "draft" && (
            <button className="btn btn-primary" onClick={() => onStatusChange("ready")}>
              Mark Ready
            </button>
          )}
          {quote.status === "ready" && (
            <button className="btn btn-primary" onClick={() => onStatusChange("sent")}>
              Send to customer
            </button>
          )}
        </div>
      </div>

      <div className="quote-table-wrap">
        <table className="quote-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Requested item</th>
              <th>Matched product</th>
              <th>Confidence</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line) => (
              <tr key={line.id} style={{ opacity: savingLineId === line.id ? 0.6 : 1 }}>
                <td>{line.lineNumber}</td>
                <td>
                  {line.sourceText}
                  <div className="source-text">requested qty: {line.sourceQuantity}</div>
                </td>
                <td>
                  {line.matchedProduct ? (
                    <div>
                      <strong>{line.matchedProduct.sku}</strong>
                      <div className="source-text">{line.matchedProduct.name}</div>
                    </div>
                  ) : (
                    <span className="source-text">No match selected</span>
                  )}
                  <ProductPicker
                    placeholder={line.matchedProduct ? "Override match…" : "Search catalog…"}
                    onSelect={(p) => handleProductOverride(line.id, p)}
                  />
                </td>
                <td>
                  <MatchBadge matchType={line.matchType} confidence={line.confidence} explanation={line.explanation} />
                </td>
                <td>
                  <input
                    className="qty-input"
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v > 0) patchLine(line.id, { quantity: v });
                    }}
                  />
                </td>
                <td>
                  <input
                    className="price-input"
                    type="number"
                    min={0}
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v >= 0) patchLine(line.id, { unitPrice: v });
                    }}
                  />
                </td>
                <td>${line.lineTotal.toFixed(2)}</td>
                <td>
                  <button className="remove-line-btn" onClick={() => handleRemoveLine(line.id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="add-line-row">
          <ProductPicker placeholder="Add a product to this quote…" onSelect={handleAddLine} />
        </div>
      </div>

      <div className="quote-footer">
        <span className="subtotal-label">Subtotal</span>
        <span className="subtotal-value">${quote.subtotal.toFixed(2)}</span>
      </div>

      {needsReview && quote.status === "draft" && (
        <div className="send-gate-note">Some line items are unmatched — select a product for each before marking this quote Ready.</div>
      )}
      {quote.status !== "sent" && <div className="send-gate-note">This quote stays private until you click “Send to customer.”</div>}
    </section>
  );
}
