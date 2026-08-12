import type { ChatMessage } from "../types";

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>
  );
}

export default function MessageBubble({ message }: { message: ChatMessage }) {
  return (
    <div className={`message-row ${message.role}`}>
      <div className="message-bubble">
        <div>{renderInline(message.text)}</div>
        {message.attachmentName && <div className="message-attachment">📎 {message.attachmentName}</div>}
      </div>
    </div>
  );
}
