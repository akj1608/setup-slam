import { useEffect, useRef, useState } from 'react'
import { askAI } from '../utils/aiChat'
import { getSuggestedQuestions } from '../utils/setupQA'
import { COPY } from '../copy'

function formatAnswer(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-white font-medium">{part.slice(2, -2)}</strong>
    }
    return part
  })
}

export default function SetupQA({ analysis, suggestions, activeProducts, stylePreset, suggestionData }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const scrollRef = useRef(null)

  const suggestedQuestions = analysis ? getSuggestedQuestions(analysis) : []

  const context = {
    analysis,
    suggestions: suggestions || [],
    activeProducts,
    stylePreset,
    suggestionData,
  }

  useEffect(() => {
    if (!analysis || messages.length > 0) return

    const scores = analysis.scores || {}
    const weak = Object.entries(scores)
      .filter(([k]) => k !== 'overall')
      .sort((a, b) => a[1] - b[1])[0] || ['organization', 50]

    const weakLabel = weak[0].charAt(0).toUpperCase() + weak[0].slice(1)

    setMessages([
      {
        role: 'assistant',
        content: COPY.askGreeting(scores.overall ?? 50, weakLabel, weak[1]),
        source: 'system',
      },
    ])
  }, [analysis])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, isTyping])

  const sendQuestion = async (text) => {
    const question = text.trim()
    if (!question || isTyping) return

    const userMessage = { role: 'user', content: question }

    setInput('')
    setMessages((prev) => [...prev, userMessage])
    setIsTyping(true)

    try {
      const result = await askAI(question, {
        history: messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role, content: m.content })),
        context,
      })

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: result.reply,
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "Couldn't get an answer right now — give it another shot in a sec.",
        },
      ])
    } finally {
      setIsTyping(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(input)
  }

  if (!analysis) return null

  return (
    <div className="rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] overflow-hidden flex flex-col h-[420px]">
      <div className="px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--color-accent-soft)] flex items-center justify-center text-lg">
            💬
          </div>
          <div>
            <h3 className="text-sm font-semibold">{COPY.askTitle}</h3>
            <p className="text-xs text-stone-400">{COPY.askSubtitle}</p>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[var(--color-accent)] text-white rounded-br-md'
                  : 'bg-[var(--color-surface-overlay)] text-gray-300 border border-[var(--color-border)] rounded-bl-md'
              }`}
            >
              {msg.role === 'assistant' ? (
                <div className="whitespace-pre-wrap">{formatAnswer(msg.content)}</div>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-[var(--color-surface-overlay)] border border-[var(--color-border)] rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1.5 items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="text-xs text-gray-500 ml-1">Thinking...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {suggestedQuestions.length > 0 && messages.length <= 1 && (
        <div className="px-5 pb-2 flex flex-wrap gap-2">
          {suggestedQuestions.map((q) => (
            <button
              key={q}
              onClick={() => sendQuestion(q)}
              disabled={isTyping}
              className="px-3 py-1.5 rounded-full text-xs bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-400 hover:text-white hover:border-[var(--color-accent)]/40 transition-colors disabled:opacity-40"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="px-4 py-3 border-t border-[var(--color-border)] flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={COPY.askPlaceholder}
          className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[var(--color-accent)]/50 transition-colors"
          disabled={isTyping}
        />
        <button
          type="submit"
          disabled={!input.trim() || isTyping}
          className="px-4 py-2.5 rounded-xl bg-[var(--color-accent)] text-white text-sm font-medium hover:brightness-110 transition-all disabled:opacity-40 disabled:hover:brightness-100"
        >
          {COPY.askSend}
        </button>
      </form>
    </div>
  )
}
