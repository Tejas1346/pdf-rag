import { useEffect, useRef, useState } from 'react';
import { sendQuery } from '../api/client';
import { FileText as DocumentIcon } from 'lucide-react';

export default function ChatWindow({ source }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Loaded **${source}**. Ask me anything about it!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Reset chat when a different document is selected
  useEffect(() => {
    setMessages([{
      role: 'assistant',
      text: `Loaded **${source}**. Ask me anything about it!`,
    }]);
    setInput('');
  }, [source]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    const query = input.trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    setInput('');
    setLoading(true);

    try {
      const data = await sendQuery(query, source);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.answer, sources: data.sources },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.response?.data?.error || 'Something went wrong. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Active doc banner */}
      <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 flex items-center gap-2">
        <DocumentIcon className="w-4 h-4 text-blue-500 shrink-0" />
        <span className="text-xs font-medium text-blue-700 truncate">{source}</span>
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto space-y-4 p-4">
        {messages.map((msg, i) => (
          <MessageBubble key={i} msg={msg} />
        ))}
        {loading && (
          <div className="flex items-start gap-3">
            <Avatar role="assistant" />
            <div className="bg-white border border-gray-200 rounded-lg rounded-tl-none px-4 py-3 shadow-sm">
              <TypingDots />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSend}
        className="border-t border-gray-200 bg-white p-4 flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this document…"
          disabled={loading}
          className="flex-1 rounded-md border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:opacity-50 transition"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex items-center justify-center w-10 h-10 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-40 transition shrink-0"
        >
          <SendIcon />
        </button>
      </form>
    </div>
  );
}

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar role={msg.role} />
      <div
        className={`max-w-[75%] rounded-lg px-4 py-3 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'bg-blue-600 text-white rounded-tr-none'
            : msg.isError
            ? 'bg-red-50 border border-red-200 text-red-700 rounded-tl-none'
            : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
        }`}
      >
        <p className="whitespace-pre-wrap">{msg.text}</p>
        {msg.sources?.length > 0 && (
          <details className="mt-2">
            <summary className="text-xs text-gray-400 cursor-pointer select-none hover:text-gray-600">
              View source chunks ({msg.sources.length})
            </summary>
            <ul className="mt-2 space-y-1">
              {msg.sources.map((s, i) => (
                <li key={i} className="text-xs text-gray-500 bg-gray-50 rounded-lg px-2 py-1 border border-gray-100">
                  {s.text}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}

function Avatar({ role }) {
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${role === 'user' ? 'bg-blue-500' : 'bg-gray-700'}`}>
      {role === 'user' ? 'U' : 'AI'}
    </div>
  );
}

function TypingDots() {
  return (
    <span className="flex gap-1 items-center h-4">
      {[0, 1, 2].map((i) => (
        <span key={i} className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
}

function SendIcon() {
  return (
    <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L15 22 11 13 2 9l20-7z" />
    </svg>
  );
}
