
"use client";

import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  AlertCircle,
  ArrowUp,
  Bot,
  CheckCircle2,
  CircleHelp,
  LoaderCircle,
  Sparkles,
  RefreshCw,
} from "lucide-react";

type ProviderStatus = {
  configured: boolean;
  provider: string;
  model: string;
};

type AnalystResponse = {
  answer: string;
  sources?: {
    label: string;
    detail: string;
  }[];
  generated_at: string | null;
  model: string;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: AnalystResponse["sources"];
};

const suggestions = [
  "Which projects need the most attention right now?",
  "Summarize overdue tasks and pending reviews.",
  "What workload pressure can you identify?",
  "What are the biggest current workflow bottlenecks?",
];

export function AIAnalystPanel() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const conversationRef = useRef<HTMLDivElement>(null);
  const requestLock = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load provider configuration.
  useEffect(() => {
    const controller = new AbortController();

    async function checkProvider() {
      try {
        const response = await fetch("/api/intelligence/ask", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Unable to check AI provider status."
          );
        }

        setStatus(data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the AI provider."
        );
      }
    }

    void checkProvider();

    return () => controller.abort();
  }, []);

  // Keep the conversation scrolled to the latest message.
  useEffect(() => {
    const container = conversationRef.current;
    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Submit a question to NexusOS AI.
  const submitQuestion = useCallback(
    async (value: string) => {
      const trimmed = value.trim();

      if (
        !trimmed ||
        requestLock.current ||
        !status?.configured
      ) {
        return;
      }

      requestLock.current = true;

      setMessages((current) => [
        ...current,
        {
          role: "user",
          content: trimmed,
        },
      ]);

      setQuestion("");
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/intelligence/ask", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
  question: trimmed,
  history: messages.slice(-10).map((message) => ({
    role: message.role,
    content: message.content,
  })),
}),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail ||
              "Ask Nexus AI could not answer this question."
          );
        }

        const result = data as AnalystResponse;

        if (!result.answer?.trim()) {
          throw new Error(
            "The AI provider returned an empty answer."
          );
        }

        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content: result.answer,
            sources: result.sources,
          },
        ]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred."
        );
      } finally {
        requestLock.current = false;
        setLoading(false);
      }
    },
    [status?.configured,messages]
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(question);
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion(question);
    }
  }

  function handleQuestionChange(value: string) {
    setQuestion(value);

    // Keep textarea dimensions predictable.
    const textarea = textareaRef.current;

    if (textarea) {
      textarea.style.height = "auto";

      textarea.style.height = `${Math.min(
        textarea.scrollHeight,
        112
      )}px`;
    }
  }

  return (
    <section
      className="
        flex w-full min-w-0 flex-col
        overflow-hidden rounded-2xl
        border border-white/[0.08]
        bg-[#0c1627]/90
        text-white
      "
    >
      {/* Header */}
      <header
        className="
          flex shrink-0 flex-wrap
          items-center justify-between
          gap-3 border-b border-white/[0.07]
          p-5 sm:p-6
        "
      >
        <div className="flex items-center gap-3">
          <div
            className="
              flex size-10 shrink-0
              items-center justify-center
              rounded-xl border border-cyan-300/20
              bg-cyan-300/[0.08] text-cyan-200
            "
          >
            <Bot size={21} />
          </div>

          <div>
            <p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">
              ASK NEXUS AI
            </p>

            <h2 className="mt-1 text-base font-semibold">
              Organizational analyst
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              Evidence-based operational intelligence
            </p>
          </div>
        </div>

        <div
          className={`
            flex max-w-full items-center gap-2
            rounded-full border px-3 py-1.5
            text-[9px] font-semibold
            ${
              status?.configured
                ? "border-emerald-300/20 bg-emerald-300/[0.06] text-emerald-300"
                : "border-amber-300/20 bg-amber-300/[0.06] text-amber-200"
            }
          `}
        >
          {status?.configured ? (
            <CheckCircle2 size={12} />
          ) : (
            <AlertCircle size={12} />
          )}

          <span className="truncate">
            {status
              ? status.configured
                ? `PROVIDER READY · ${status.model}`
                : "PROVIDER NOT CONFIGURED"
              : "CHECKING PROVIDER"}
          </span>
        </div>
      </header>

      {/* Provider configuration warning */}
      {!status?.configured && status !== null && (
        <div className="mx-5 mt-5 rounded-xl border border-amber-300/15 bg-amber-300/[0.045] p-4 sm:mx-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-100">
            <CircleHelp size={15} />
            Connect a model provider
          </div>

          <p className="mt-2 text-[11px] leading-5 text-slate-400">
            Configure NEXUS_AI_API_KEY in backend/.env and
            restart FastAPI. Your API key remains on the
            backend and is never sent to the browser.
          </p>
        </div>
      )}

      {/* Conversation area */}
      <div
        ref={conversationRef}
        aria-live="polite"
        className="
          h-[380px] min-h-[320px] max-h-[520px]
          min-w-0 overflow-x-hidden overflow-y-auto
          overscroll-contain
          [scrollbar-gutter:stable]
          p-5 sm:p-6
        "
      >
        {messages.length === 0 ? (
          <div
            className="
              flex min-h-full flex-col
              items-center justify-center
              rounded-xl border border-white/[0.06]
              bg-[#091321] p-5 sm:p-6
            "
          >
            <div
              className="
                flex size-12 items-center justify-center
                rounded-2xl border border-cyan-300/20
                bg-cyan-300/[0.07] text-cyan-200
              "
            >
              <Sparkles size={21} />
            </div>

            <h3 className="mt-4 text-center text-sm font-semibold">
              What would you like to understand?
            </h3>

            <p className="mx-auto mt-2 max-w-lg text-center text-[11px] leading-5 text-slate-400">
              Ask about project risk, overdue work, workload
              distribution, pending reviews or operational
              bottlenecks. Answers are grounded in data visible
              to your account.
            </p>

            <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={!status?.configured || loading}
                  onClick={() => void submitQuestion(item)}
                  className="
                    min-w-0 rounded-xl
                    border border-white/[0.07]
                    bg-white/[0.025] p-3
                    text-left text-[10px] leading-5
                    text-slate-300 transition-colors
                    hover:border-cyan-300/25
                    hover:bg-cyan-300/[0.04]
                    hover:text-white
                    disabled:cursor-not-allowed
                    disabled:opacity-45
                  "
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex min-w-0 ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`
                    min-w-0 max-w-[94%] overflow-hidden
                    rounded-2xl p-4 sm:max-w-[88%]
                    ${
                      message.role === "user"
                        ? "bg-cyan-300/[0.10] text-cyan-50"
                        : "border border-white/[0.07] bg-[#091321] text-slate-200"
                    }
                  `}
                >
                  <p className="mb-3 text-[9px] font-bold tracking-wider text-cyan-300">
                    {message.role === "user" ? "YOU" : "NEXUS AI"}
                  </p>

                  {message.role === "user" ? (
                    <p className="whitespace-pre-wrap break-words text-[12px] leading-6">
                      {message.content}
                    </p>
                  ) : (
                    <div
                      className="
                        break-words text-[12px] leading-6
                        [&_p]:mb-3
                        [&_h1]:mb-3 [&_h1]:mt-5
                        [&_h1]:text-base [&_h1]:font-bold
                        [&_h2]:mb-2 [&_h2]:mt-5
                        [&_h2]:text-sm [&_h2]:font-bold
                        [&_h3]:mb-2 [&_h3]:mt-4
                        [&_h3]:text-xs [&_h3]:font-bold
                        [&_strong]:font-semibold [&_strong]:text-white
                        [&_em]:italic
                        [&_ul]:my-3 [&_ul]:list-disc
                        [&_ul]:space-y-1 [&_ul]:pl-5
                        [&_ol]:my-3 [&_ol]:list-decimal
                        [&_ol]:space-y-1 [&_ol]:pl-5
                        [&_li]:pl-1
                        [&_blockquote]:my-3
                        [&_blockquote]:border-l-2
                        [&_blockquote]:border-cyan-300/40
                        [&_blockquote]:pl-3 [&_blockquote]:text-slate-400
                        [&_hr]:my-4 [&_hr]:border-white/10
                        [&_a]:text-cyan-300 [&_a]:underline
                        [&_code]:rounded [&_code]:bg-white/[0.07]
                        [&_code]:px-1 [&_code]:py-0.5
                        [&_code]:text-cyan-200
                        [&_pre]:my-3 [&_pre]:overflow-x-auto
                        [&_pre]:rounded-lg [&_pre]:bg-black/30
                        [&_pre]:p-3
                        [&_pre_code]:bg-transparent
                        [&_pre_code]:p-0
                        [&_table]:my-3 [&_table]:w-full
                        [&_table]:border-collapse
                        [&_th]:border [&_th]:border-white/10
                        [&_th]:bg-white/[0.04] [&_th]:p-2
                        [&_td]:border [&_td]:border-white/10
                        [&_td]:p-2
                      "
                    >
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({ children, href }) => (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  )}

                  {message.sources?.map((source) => (
                    <div
                      key={source.label}
                      className="
                        mt-4 border-t border-white/[0.07]
                        pt-3 text-[9px] leading-5 text-slate-500
                      "
                    >
                      <span className="font-semibold text-slate-400">
                        Source: {source.label}
                      </span>
                      <p>{source.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-3 rounded-xl border border-cyan-300/10 bg-cyan-300/[0.035] p-3 text-[10px] text-cyan-200">
                <LoaderCircle
                  size={15}
                  className="shrink-0 animate-spin"
                />

                <span>
                  Analyzing authorized operational data...
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error display */}
      {error && (
        <div
          role="alert"
          className="
            mx-5 mb-3 flex items-start gap-2
            rounded-lg border border-rose-300/15
            bg-rose-300/[0.05] p-3
            text-[10px] leading-5 text-rose-200
            sm:mx-6
          "
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-rose-200/70 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* Fixed composer area */}
      <div
        className="
          shrink-0 border-t border-white/[0.07]
          bg-[#0c1627] p-4 sm:p-5
        "
      >
        <form
          onSubmit={handleSubmit}
          className="
            grid min-w-0 grid-cols-[minmax(0,1fr)_40px]
            items-end gap-2 rounded-xl
            border border-white/10 bg-[#091321]
            p-2 transition-colors
            focus-within:border-cyan-300/40
          "
        >
          <textarea
            ref={textareaRef}
            value={question}
            onChange={(event) =>
              handleQuestionChange(event.target.value)
            }
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={2000}
            disabled={!status?.configured || loading}
            placeholder="Ask Nexus about your organization's operations..."
            className="
              block w-full min-w-0
              min-h-[48px] max-h-28
              resize-none overflow-y-auto
              bg-transparent px-3 py-2
              text-[12px] leading-5 text-white
              outline-none
              placeholder:text-slate-600
              disabled:cursor-not-allowed
            "
          />

          <button
            type="submit"
            disabled={
              !status?.configured ||
              !question.trim() ||
              loading
            }
            aria-label="Send question"
            title="Send question"
            className="
              mb-1 flex size-9 shrink-0
              items-center justify-center
              rounded-lg bg-cyan-300
              text-slate-950 transition-colors
              hover:bg-cyan-200
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            {loading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <ArrowUp size={17} />
            )}
          </button>
        </form>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[9px] leading-4 text-slate-600">
            Enter to send · Shift + Enter for a new line
          </p>

          <p className="text-[9px] text-slate-600">
            {question.length}/2000
          </p>
        </div>

        <p className="mt-2 text-[9px] leading-4 text-slate-600">
          AI answers are advisory and evidence-bound. Nexus AI
          cannot approve requests or modify records.
        </p>
      </div>
    </section>
  );
}
