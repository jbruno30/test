import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../types";
import MessageBubble from "./MessageBubble";

interface Props {
  messages: ChatMessage[];
  loading: boolean;
  busy: boolean;
  onSendText: (text: string) => void;
  onUpload: (file: File) => void;
}

export default function ChatPanel({ messages, loading, busy, onSendText, onUpload }: Props) {
  const [text, setText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  function submitText() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendText(trimmed);
    setText("");
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    e.target.value = "";
  }

  return (
    <section className="chat-panel">
      <div className="chat-messages" ref={scrollRef}>
        {loading && <div className="chat-empty">Loading conversation…</div>}
        {!loading && messages.length === 0 && (
          <div className="chat-empty">
            Attach a customer RFQ spreadsheet (.xlsx or .csv) with product descriptions, SKUs, and quantities to get started.
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        {busy && (
          <div className="message-row assistant">
            <div className="message-bubble">Parsing file and matching line items against the catalog…</div>
          </div>
        )}
      </div>

      <div className="chat-composer">
        <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleFileChange} />
        <button
          className="icon-button"
          title="Attach RFQ file"
          aria-label="Attach RFQ file"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
        >
          📎
        </button>
        <textarea
          placeholder="Ask a question or type 'help'…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submitText();
            }
          }}
        />
        <button className="icon-button send-button" title="Send" aria-label="Send message" onClick={submitText}>
          ➤
        </button>
      </div>
    </section>
  );
}
