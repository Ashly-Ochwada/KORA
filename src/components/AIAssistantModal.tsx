import React, { useState } from 'react';
import { X, Send, ArrowRight, Sparkles } from 'lucide-react';
import { CurrencyCode, Product } from '../types/marketplace';
import { formatPrice } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface AIAssistantModalProps {
  products: Product[];
  currency: CurrencyCode;
  onClose: () => void;
  onInspectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  recommendedIds?: string[];
  followUp?: string;
}

const STARTER_QUERIES = [
  'Find me a good laptop for software development under KES 100,000.',
  'Show me elegant dresses for a birthday dinner.',
  'Find skincare products suitable for sensitive skin under KES 5,000.',
  'Compare flagship noise-cancelling headphones and cameras in stock.',
];

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  products,
  currency,
  onClose,
  onInspectProduct,
  onAddToCart,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Welcome to the KORA Shopping Concierge. Tell me your budget in KES (or USD/EUR/GBP), occasion, skin preference, or technical specs, and I will match verified in-stock listings from our marketplace.',
    },
  ]);

  const sendQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const nextTurns: ChatTurn[] = [...turns, { role: 'user', text: trimmed }];
    setTurns(nextTurns);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          currency,
          history: nextTurns.map((t) => ({ role: t.role, text: t.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to process request.');
      }
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply,
          recommendedIds: data.recommendedProductIds,
          followUp: data.followUpSuggestion,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="KORA Shopping Concierge"
    >
      <div className="w-full max-w-lg h-full bg-[#FAFAF8] border-l border-[#E5E2DC] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E2DC]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#B45309]" />
            <div>
              <h3 className="font-display text-xl text-[#141413]">Shopping Concierge</h3>
              <p className="text-[11px] text-[#57534E]">Grounded in live KORA inventory & KES pricing</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping concierge"
            className="p-2 rounded-lg text-[#57534E] hover:bg-[#F2F0EB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Starter Prompts */}
        <div className="px-6 py-3 border-b border-[#E5E2DC] bg-[#F2F0EB] flex flex-wrap gap-1.5">
          {STARTER_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendQuery(q)}
              className="text-left text-[11px] px-2.5 py-1.5 rounded-md bg-white border border-[#E5E2DC] text-[#44403C] hover:border-[#141413] hover:text-[#141413] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Conversation History */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {turns.map((turn, idx) => (
            <div key={idx} className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-[#141413] text-[#FAFAF8]'
                    : 'bg-[#F2F0EB] border border-[#E5E2DC] text-[#141413]'
                }`}
              >
                {turn.text}
              </div>

              {turn.recommendedIds && turn.recommendedIds.length > 0 && (
                <div className="mt-3 w-full space-y-2">
                  {turn.recommendedIds.map((pid) => {
                    const p = products.find((item) => item.id === pid);
                    if (!p) return null;
                    return (
                      <div
                        key={p.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-[#E5E2DC]"
                      >
                        <ProductVisual product={p} compact className="w-16 h-16 rounded-lg shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] text-[#57534E]">{p.brand} · {p.stock} in stock</p>
                          <button
                            type="button"
                            onClick={() => onInspectProduct(p)}
                            className="text-xs font-semibold text-[#141413] hover:underline truncate block w-full text-left"
                          >
                            {p.name}
                          </button>
                          <p className="text-xs font-mono-num font-semibold text-[#B45309] mt-0.5">
                            {formatPrice(p.priceKes, currency)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddToCart(p)}
                          className="px-3 py-1.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-[11px] font-medium whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {turn.followUp && (
                <button
                  type="button"
                  onClick={() => sendQuery(turn.followUp!)}
                  className="mt-2 inline-flex items-center gap-1 text-xs text-[#B45309] hover:underline"
                >
                  {turn.followUp}
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          {loading && (
            <div className="text-xs text-[#57534E]">Checking live inventory and specs...</div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="p-4 border-t border-[#E5E2DC] bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for products, outfits, specs, or budget matches..."
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-sm focus:outline-none focus:border-[#141413]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="p-2.5 rounded-lg bg-[#141413] text-[#FAFAF8] hover:bg-[#292926] disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
