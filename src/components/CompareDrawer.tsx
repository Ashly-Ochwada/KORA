import React from 'react';
import { X, Trash2, Star, ShoppingBag } from 'lucide-react';
import { CurrencyCode, Product } from '../types/marketplace';
import { formatPrice } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface CompareDrawerProps {
  products: Product[];
  currency: CurrencyCode;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onInspect: (product: Product) => void;
}

export const CompareDrawer: React.FC<CompareDrawerProps> = ({
  products,
  currency,
  onClose,
  onRemove,
  onAddToCart,
  onInspect,
}) => {
  const allSpecKeys = Array.from(
    new Set(products.flatMap((p) => Object.keys(p.specs)))
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Product Comparison"
    >
      <div className="w-full max-w-5xl max-h-[88vh] overflow-y-auto bg-[#FAFAF8] rounded-xl border border-[#E5E2DC] shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#E5E2DC]">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#57534E]">Side-by-Side Evaluation</p>
            <h3 className="font-display text-2xl text-[#141413]">Compare Selected Products ({products.length}/3)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="p-2 rounded-lg text-[#57534E] hover:bg-[#F2F0EB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {products.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#57534E]">
            Select up to 3 products from the marketplace using the Compare button to evaluate specs, pricing, and warranty side by side.
          </div>
        ) : (
          <div className="overflow-x-auto mt-6">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr>
                  <th className="w-40 py-3 px-3 text-[#57534E] font-medium align-top border-b border-[#E5E2DC]">
                    Attribute
                  </th>
                  {products.map((p) => (
                    <th key={p.id} className="min-w-[210px] py-3 px-4 border-b border-[#E5E2DC] align-top">
                      <div className="flex flex-col gap-2">
                        <div className="relative">
                          <ProductVisual product={p} compact className="w-full aspect-[4/3] rounded-lg border border-[#E5E2DC]" />
                          <button
                            type="button"
                            onClick={() => onRemove(p.id)}
                            aria-label={`Remove ${p.name} from comparison`}
                            className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 text-[#57534E] hover:text-red-700 border border-[#E5E2DC]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-[11px] uppercase tracking-wider text-[#57534E]">{p.brand}</span>
                        <button
                          type="button"
                          onClick={() => onInspect(p)}
                          className="text-left text-sm font-semibold text-[#141413] hover:underline"
                        >
                          {p.name}
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                <tr>
                  <td className="py-3 px-3 text-[#57534E]">Price</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 font-mono-num text-sm font-semibold text-[#141413]">
                      {formatPrice(p.priceKes, currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-3 text-[#57534E]">Rating</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 font-mono-num">
                      <span className="inline-flex items-center gap-1 text-[#141413]">
                        <Star className="w-3.5 h-3.5 fill-[#B45309] text-[#B45309]" />
                        {p.rating.toFixed(1)} ({p.reviewCount} reviews)
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-3 text-[#57534E]">Seller & Origin</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 text-[#141413]">
                      {p.sellerName} · {p.origin}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-3 text-[#57534E]">Material</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 text-[#44403C]">{p.material}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-3 text-[#57534E]">Warranty & Returns</td>
                  {products.map((p) => (
                    <td key={p.id} className="py-3 px-4 text-[#44403C]">
                      {p.warranty ? `${productWarranty(p.warranty)} · ` : ''}
                      {p.returnPolicy}
                    </td>
                  ))}
                </tr>
                {allSpecKeys.map((specKey) => (
                  <tr key={specKey}>
                    <td className="py-3 px-3 text-[#57534E]">{specKey}</td>
                    {products.map((p) => (
                      <td key={p.id} className="py-3 px-4 text-[#141413]">
                        {p.specs[specKey] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-4 px-3" />
                  {products.map((p) => (
                    <td key={p.id} className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => onAddToCart(p)}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium hover:bg-[#292926]"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Add to Bag
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

function productWarranty(w: string) {
  return w;
}
