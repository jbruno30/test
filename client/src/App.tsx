import { useEffect, useState } from "react";
import "./App.css";
import { api } from "./api";
import ChatPanel from "./components/ChatPanel";
import QuotePanel from "./components/QuotePanel";
import type { ChatMessage, Quote } from "./types";

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getChatMessages()
      .then(({ messages }) => {
        setMessages(messages);
        const lastQuoteId = [...messages].reverse().find((m) => m.quoteId)?.quoteId;
        if (lastQuoteId) {
          return api.getQuote(lastQuoteId).then(({ quote }) => setQuote(quote));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSendText(text: string) {
    setError(null);
    try {
      const { userMessage, assistantMessage } = await api.sendChatMessage(text);
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleUpload(file: File) {
    setError(null);
    setBusy(true);
    try {
      const { quote: newQuote, message } = await api.uploadRfq(file);
      const userAttachmentMessage: ChatMessage = {
        id: `local-${Date.now()}`,
        role: "user",
        text: `Uploaded RFQ file: ${file.name}`,
        attachmentName: file.name,
        quoteId: null,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userAttachmentMessage, message]);
      if (newQuote) {
        const { quote: fullQuote } = await api.getQuote(newQuote.id);
        setQuote(fullQuote);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function refreshQuote(next: Quote) {
    setQuote(next);
  }

  async function handleStatusChange(status: "draft" | "ready" | "sent") {
    if (!quote) return;
    setError(null);
    try {
      const { quote: updated } = await api.setQuoteStatus(quote.id, status);
      setQuote(updated);
      if (status === "sent") {
        const { messages: refreshed } = await api.getChatMessages();
        setMessages(refreshed);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>RFQ Copilot</h1>
          <p>Upload a customer RFQ spreadsheet, review AI-matched line items, and manage the draft quote.</p>
        </div>
      </header>

      {error && (
        <div className="error-banner" role="alert">
          {error}
          <button onClick={() => setError(null)} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      <main className="app-main">
        <ChatPanel messages={messages} loading={loading} busy={busy} onSendText={handleSendText} onUpload={handleUpload} />
        <QuotePanel quote={quote} onQuoteChange={refreshQuote} onStatusChange={handleStatusChange} />
      </main>
    </div>
  );
}
