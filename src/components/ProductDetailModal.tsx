import React, { useState } from 'react';
import {
  X,
  Star,
  ShieldCheck,
  Truck,
  Heart,
  Scale,
  Box,
  Sparkles,
  ThumbsUp,
  Check,
  Ruler,
  Plus,
} from 'lucide-react';
import { CurrencyCode, Product, WishlistCollection } from '../types/marketplace';
import { formatPrice } from '../utils/currency';
import { ProductVisual } from './ProductVisual';
import { ThreeProductStudio } from './ThreeProductStudio';

interface ProductDetailModalProps {
  product: Product;
  allProducts: Product[];
  currency: CurrencyCode;
  wishlistCollections: WishlistCollection[];
  isCompared: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, size?: string) => void;
  onToggleWishlist: (productId: string, collectionId: string) => void;
  onToggleCompare: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onSubmitReview: (
    productId: string,
    payload: { author: string; location: string; rating: number; title: string; comment: string }
  ) => Promise<void>;
  onMarkHelpful: (productId: string, reviewId: string) => Promise<void>;
  onAskQuestion: (productId: string, author: string, question: string) => Promise<void>;
}

const DELIVERY_ZONES = [
  { city: 'Nairobi (Westlands / Kilimani / CBD)', eta: 'Same-Day Express (by 7:00 PM)', feeKes: 0 },
  { city: 'Mombasa / Kisumu / Nakuru', eta: '1–2 Business Days via Kora Express', feeKes: 450 },
  { city: 'Kampala / Kigali / Dar es Salaam', eta: '2–4 Business Days Regional Air', feeKes: 1400 },
  { city: 'London / EU / New York', eta: '4–6 Business Days DHL Worldwide', feeKes: 3200 },
];

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  allProducts,
  currency,
  wishlistCollections,
  isCompared,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onToggleCompare,
  onSelectProduct,
  onSubmitReview,
  onMarkHelpful,
  onAskQuestion,
}) => {
  const [selectedColor, setSelectedColor] = useState(product.colors[0]?.name || 'Standard');
  const [selectedColorHex, setSelectedColorHex] = useState(product.colors[0]?.hex || '#141413');
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[1] || product.sizes?.[0]);
  const [viewMode, setViewMode] = useState<'studio' | '3d' | 'tryon'>('studio');
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews' | 'qa'>('specs');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [deliveryZoneIdx, setDeliveryZoneIdx] = useState(0);
  const [tryOnLighting, setTryOnLighting] = useState<'daylight' | 'warm' | 'evening'>('daylight');
  const [tryOnSkinTone, setTryOnSkinTone] = useState('#7D4E38');
  const [selectedCollectionId, setSelectedCollectionId] = useState(wishlistCollections[0]?.id || 'wl-fashion');

  // Review form state
  const [revAuthor, setRevAuthor] = useState('');
  const [revLocation, setRevLocation] = useState('Nairobi, KE');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Q&A form state
  const [questionText, setQuestionText] = useState('');
  const [submittingQ, setSubmittingQ] = useState(false);

  const isSavedInAny = wishlistCollections.some((c) => c.productIds.includes(product.id));
  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id && (p.department === product.department || p.sellerId === product.sellerId))
    .slice(0, 3);

  const bundlePartner = allProducts.find((p) => p.id !== product.id && p.department !== product.department) || relatedProducts[0];

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revComment.trim()) return;
    setSubmittingReview(true);
    try {
      await onSubmitReview(product.id, {
        author: revAuthor,
        location: revLocation,
        rating: revRating,
        title: revTitle || 'Verified Purchase Review',
        comment: revComment,
      });
      setRevAuthor('');
      setRevTitle('');
      setRevComment('');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    setSubmittingQ(true);
    try {
      await onAskQuestion(product.id, 'Marketplace Shopper', questionText);
      setQuestionText('');
    } finally {
      setSubmittingQ(false);
    }
  };

  const zone = DELIVERY_ZONES[deliveryZoneIdx];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-[#FAFAF8] rounded-xl border border-[#E5E2DC] shadow-2xl">
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-[#FAFAF8]/95 border-b border-[#E5E2DC]">
          <div className="flex items-center gap-2 text-xs text-[#57534E] truncate">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.subCategory}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="p-2 rounded-lg text-[#57534E] hover:text-[#141413] hover:bg-[#F2F0EB] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 md:p-8">
          {/* Left Column: Media, 3D Studio & Virtual Try-On */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center gap-2 border-b border-[#E5E2DC] pb-3">
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  viewMode === 'studio' ? 'bg-[#141413] text-[#FAFAF8]' : 'bg-[#F2F0EB] text-[#44403C] hover:bg-[#E7E5DF]'
                }`}
              >
                Studio View
              </button>
              {product.threeDModel && (
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    viewMode === '3d' ? 'bg-[#141413] text-[#FAFAF8]' : 'bg-[#F2F0EB] text-[#44403C] hover:bg-[#E7E5DF]'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  360° 3D Studio
                </button>
              )}
              {product.virtualTryOnMode && (
                <button
                  type="button"
                  onClick={() => setViewMode('tryon')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    viewMode === 'tryon' ? 'bg-[#141413] text-[#FAFAF8]' : 'bg-[#F2F0EB] text-[#44403C] hover:bg-[#E7E5DF]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {product.virtualTryOnMode === 'room'
                    ? 'Room Preview'
                    : product.virtualTryOnMode === 'makeup'
                    ? 'Shade Try-On'
                    : 'Fit Visualizer'}
                </button>
              )}
            </div>

            {viewMode === 'studio' && (
              <ProductVisual
                product={product}
                selectedColorHex={selectedColorHex}
                className="w-full aspect-[4/3] rounded-xl border border-[#E5E2DC]"
              />
            )}

            {viewMode === '3d' && product.threeDModel && (
              <ThreeProductStudio
                activeModel={product.threeDModel}
                activeColorHex={selectedColorHex}
                onSelectColorHex={(hex) => setSelectedColorHex(hex)}
                heightClass="h-[440px]"
                compactMode
              />
            )}

            {viewMode === 'tryon' && (
              <div className="w-full aspect-[4/3] rounded-xl border border-[#E5E2DC] overflow-hidden flex flex-col justify-between p-6 bg-[#F2F0EB]">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#57534E]">
                      Interactive Preview
                    </p>
                    <h4 className="font-display text-2xl text-[#141413]">
                      {product.virtualTryOnMode === 'room'
                        ? 'Architectural Interior Scale Check'
                        : product.virtualTryOnMode === 'makeup'
                        ? 'Complexion & Pigment Shade Preview'
                        : 'Tailored Silhouette Drape Preview'}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['daylight', 'warm', 'evening'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTryOnLighting(mode)}
                        className={`px-2.5 py-1 rounded text-xs capitalize ${
                          tryOnLighting === mode ? 'bg-[#141413] text-white' : 'bg-white text-[#44403C]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Interactive Simulation Stage */}
                <div
                  className="my-4 flex-1 rounded-lg border border-[#E5E2DC] flex items-center justify-center relative overflow-hidden transition-colors duration-300"
                  style={{
                    backgroundColor:
                      tryOnLighting === 'daylight'
                        ? '#F7F5F0'
                        : tryOnLighting === 'warm'
                        ? '#EFE3CE'
                        : '#262320',
                  }}
                >
                  {product.virtualTryOnMode === 'makeup' ? (
                    <div className="flex items-center gap-8">
                      <div
                        className="w-32 h-32 rounded-full border-4 border-white/60 shadow-inner flex items-center justify-center relative"
                        style={{ backgroundColor: tryOnSkinTone }}
                      >
                        <div
                          className="w-16 h-6 rounded-full opacity-90 shadow-sm"
                          style={{ backgroundColor: selectedColorHex }}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <span className={`text-xs font-medium ${tryOnLighting === 'evening' ? 'text-white' : 'text-[#141413]'}`}>
                          Skin Undertone Reference
                        </span>
                        <div className="flex gap-2">
                          {['#F3D2B3', '#C98E63', '#8D5534', '#5A3422', '#3B2217'].map((tone) => (
                            <button
                              key={tone}
                              type="button"
                              aria-label="Select complexion tone"
                              onClick={() => setTryOnSkinTone(tone)}
                              className={`w-6 h-6 rounded-full border-2 ${
                                tryOnSkinTone === tone ? 'border-[#B45309] scale-110' : 'border-white'
                              }`}
                              style={{ backgroundColor: tone }}
                            />
                          ))}
                        </div>
                        <span className={`text-xs ${tryOnLighting === 'evening' ? 'text-stone-300' : 'text-[#57534E]'}`}>
                          Selected Finish: {selectedColor}
                        </span>
                      </div>
                    </div>
                  ) : product.virtualTryOnMode === 'room' ? (
                    <div className="w-full h-full flex flex-col items-center justify-end p-6">
                      <div
                        className="w-40 h-28 rounded-t-full transition-all duration-300 shadow-lg"
                        style={{
                          background: `radial-gradient(circle at 50% 60%, #FFF6D6, ${selectedColorHex})`,
                          boxShadow: tryOnLighting === 'evening' ? '0 0 60px rgba(245, 158, 11, 0.55)' : 'none',
                        }}
                      />
                      <div className="w-64 h-4 bg-[#A8A29E]/50 rounded-sm mt-2" />
                      <p className={`mt-3 text-xs ${tryOnLighting === 'evening' ? 'text-stone-300' : 'text-[#57534E]'}`}>
                        Proportioned for a 1.4m dining or bedside console · {selectedColor}
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-8">
                      <svg viewBox="0 0 120 180" className="w-28 h-44" aria-hidden="true">
                        <circle cx="60" cy="24" r="14" fill="#A8A29E" />
                        <path d="M36 46 L60 54 L84 46 L94 148 H26 Z" fill={selectedColorHex} stroke="#141413" strokeWidth="2" />
                      </svg>
                      <div className="max-w-xs space-y-1.5">
                        <p className={`text-sm font-semibold ${tryOnLighting === 'evening' ? 'text-white' : 'text-[#141413]'}`}>
                          Fit Calibration: Size {selectedSize || 'M'}
                        </p>
                        <p className={`text-xs leading-relaxed ${tryOnLighting === 'evening' ? 'text-stone-300' : 'text-[#57534E]'}`}>
                          {product.fitNotes || 'True-to-size architectural drape calibrated for 168–180cm stature.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tabs below visual: Specs, Reviews, Q&A */}
            <div className="mt-2 border-t border-[#E5E2DC] pt-5">
              <div className="flex items-center gap-6 border-b border-[#E5E2DC] mb-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('specs')}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'specs' ? 'border-[#141413] text-[#141413]' : 'border-transparent text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  Details & Specifications
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'reviews' ? 'border-[#141413] text-[#141413]' : 'border-transparent text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  Verified Reviews ({product.reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('qa')}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'qa' ? 'border-[#141413] text-[#141413]' : 'border-transparent text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  Questions ({product.questions.length})
                </button>
              </div>

              {activeTab === 'specs' && (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-[#44403C]">{product.description}</p>
                  {product.ingredientsOrUsage && (
                    <div className="p-4 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-xs leading-relaxed text-[#44403C]">
                      <span className="font-semibold text-[#141413] block mb-1">Ingredients & Usage</span>
                      {product.ingredientsOrUsage}
                    </div>
                  )}
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-2 text-xs">
                    <div className="flex justify-between py-2 border-b border-[#E5E2DC]">
                      <dt className="text-[#57534E]">Material</dt>
                      <dd className="font-medium text-[#141413] text-right">{product.material}</dd>
                    </div>
                    {Object.entries(product.specs).map(([key, val]) => (
                      <div key={key} className="flex justify-between gap-4 py-2 border-b border-[#E5E2DC]">
                        <dt className="text-[#57534E]">{key}</dt>
                        <dd className="font-medium text-[#141413] text-right">{val}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-6">
                  {product.reviews.length === 0 ? (
                    <p className="text-sm text-[#57534E]">Be the first verified shopper to review this item.</p>
                  ) : (
                    <div className="space-y-4">
                      {product.reviews.map((rev) => (
                        <div key={rev.id} className="pb-4 border-b border-[#E5E2DC]">
                          <div className="flex items-center justify-between text-xs text-[#57534E] mb-1">
                            <span>
                              <strong className="text-[#141413]">{rev.author}</strong> · {rev.location}
                              {rev.verifiedPurchase && ' · Verified Purchase'}
                            </span>
                            <span className="font-mono-num">{rev.date}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[#B45309] mb-1.5">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-current" />
                            ))}
                            <span className="ml-2 text-sm font-semibold text-[#141413]">{rev.title}</span>
                          </div>
                          <p className="text-sm text-[#44403C] mb-2">{rev.comment}</p>
                          <button
                            type="button"
                            onClick={() => onMarkHelpful(product.id, rev.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-[#57534E] hover:text-[#141413]"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                            Helpful ({rev.helpfulCount})
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleReviewSubmit} className="p-4 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] space-y-3">
                    <h4 className="text-sm font-semibold text-[#141413]">Write a Customer Review</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={revAuthor}
                        onChange={(e) => setRevAuthor(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="City (e.g. Nairobi)"
                        value={revLocation}
                        onChange={(e) => setRevLocation(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                      />
                      <select
                        value={revRating}
                        onChange={(e) => setRevRating(Number(e.target.value))}
                        className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} Stars
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      placeholder="Review headline"
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                    <textarea
                      required
                      rows={2}
                      placeholder="Share sizing, material, or performance feedback..."
                      value={revComment}
                      onChange={(e) => setRevComment(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-4 py-2 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium hover:bg-[#292926] disabled:opacity-50"
                    >
                      {submittingReview ? 'Submitting...' : 'Post Review'}
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'qa' && (
                <div className="space-y-4">
                  {product.questions.map((q) => (
                    <div key={q.id} className="pb-3 border-b border-[#E5E2DC] space-y-1">
                      <p className="text-sm font-medium text-[#141413]">Q: {q.question}</p>
                      <p className="text-xs text-[#44403C]">A: {q.answer}</p>
                      <p className="text-[11px] text-[#78716C]">
                        Asked by {q.author} · {q.date}
                      </p>
                    </div>
                  ))}
                  <form onSubmit={handleQuestionSubmit} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ask the seller about compatibility, sizing, or delivery..."
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submittingQ}
                      className="px-4 py-2 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium whitespace-nowrap"
                    >
                      Ask Seller
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#57534E] mb-2">
                <span>Sold by {product.sellerName}</span>
                <span aria-hidden="true">·</span>
                <span>{product.sellerLocation}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#141413] font-medium">
                  <Star className="w-3.5 h-3.5 fill-[#B45309] text-[#B45309]" />
                  {product.rating.toFixed(1)} ({product.reviewCount})
                </span>
              </div>

              <h2 className="font-display text-3xl text-[#141413] leading-tight text-balance">
                {product.name}
              </h2>

              <p className="mt-2 text-sm text-[#44403C] leading-relaxed">{product.shortDescription}</p>
            </div>

            {/* Pricing & Availability */}
            <div className="py-4 border-y border-[#E5E2DC] flex items-baseline justify-between">
              <div className="flex items-baseline gap-3">
                <span className="font-mono-num text-2xl font-semibold text-[#141413]">
                  {formatPrice(product.priceKes, currency)}
                </span>
                {product.originalPriceKes && (
                  <span className="font-mono-num text-sm text-[#78716C] line-through">
                    {formatPrice(product.originalPriceKes, currency)}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-[#141413]">
                {product.stock > 5
                  ? `In Stock (${product.stock} available)`
                  : product.stock > 0
                  ? `Low Stock (${product.stock} left)`
                  : 'Currently Out of Stock'}
              </span>
            </div>

            {currency !== CurrencyCode.KES && (
              <p className="text-[11px] text-[#57534E] -mt-3">
                Estimated conversion from base listing ({formatPrice(product.priceKes, CurrencyCode.KES)}). Final charge settles transparently at checkout.
              </p>
            )}

            {/* Color Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#57534E]">Color / Variant</span>
                <span className="font-medium text-[#141413]">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setSelectedColor(c.name);
                      setSelectedColorHex(c.hex);
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                      selectedColor === c.name
                        ? 'border-[#141413] bg-[#F2F0EB] font-medium text-[#141413]'
                        : 'border-[#E5E2DC] bg-white text-[#57534E] hover:border-[#A8A29E]'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selection + Guide */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#57534E]">Select Size</span>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#141413] underline underline-offset-2"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    {showSizeGuide ? 'Hide Size Guide' : 'Size & Fit Guide'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[44px] h-10 px-3 rounded-lg border text-xs font-medium transition-colors ${
                        selectedSize === sz
                          ? 'border-[#141413] bg-[#141413] text-[#FAFAF8]'
                          : 'border-[#E5E2DC] bg-white text-[#141413] hover:border-[#A8A29E]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                {showSizeGuide && (
                  <div className="p-3 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-xs text-[#44403C] space-y-1">
                    <p className="font-semibold text-[#141413]">International Sizing & Fit</p>
                    <p>{product.fitNotes || 'Standard international EU/UK tailoring scale. Order your regular size.'}</p>
                  </div>
                )}
              </div>
            )}

            {/* Primary Purchase CTA + Wishlist & Compare */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => onAddToCart(product, selectedColor, selectedSize)}
                className="w-full py-3.5 px-6 rounded-lg bg-[#141413] text-[#FAFAF8] text-sm font-medium hover:bg-[#292926] disabled:opacity-40 transition-colors"
              >
                {product.stock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
              </button>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Wishlist collection"
                  value={selectedCollectionId}
                  onChange={(e) => setSelectedCollectionId(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-lg border border-[#E5E2DC] bg-white text-xs text-[#141413]"
                >
                  {wishlistCollections.map((col) => (
                    <option key={col.id} value={col.id}>
                      Save to: {col.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id, selectedCollectionId)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                    isSavedInAny
                      ? 'border-[#B45309] bg-[#FEF3C7]/40 text-[#92400E]'
                      : 'border-[#E5E2DC] bg-white text-[#141413] hover:bg-[#F2F0EB]'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isSavedInAny ? 'fill-[#B45309] text-[#B45309]' : ''}`} />
                  {isSavedInAny ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleCompare(product.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                    isCompared
                      ? 'border-[#141413] bg-[#141413] text-[#FAFAF8]'
                      : 'border-[#E5E2DC] bg-white text-[#141413] hover:bg-[#F2F0EB]'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  {isCompared ? 'Comparing' : 'Compare'}
                </button>
              </div>
            </div>

            {/* Delivery Estimator & Trust */}
            <div className="p-4 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#141413]">
                  <Truck className="w-4 h-4 text-[#B45309]" />
                  Delivery Estimate
                </span>
                <select
                  value={deliveryZoneIdx}
                  onChange={(e) => setDeliveryZoneIdx(Number(e.target.value))}
                  className="px-2 py-1 rounded bg-white border border-[#E5E2DC] text-xs text-[#141413] max-w-[200px]"
                >
                  {DELIVERY_ZONES.map((z, idx) => (
                    <option key={z.city} value={idx}>
                      {z.city}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between text-[#44403C]">
                <span>{zone.eta}</span>
                <span className="font-mono-num font-medium text-[#141413]">
                  {zone.feeKes === 0 ? 'Free' : formatPrice(zone.feeKes, currency)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E5E2DC] flex flex-col gap-1 text-[#57534E]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#141413]" />
                  {product.returnPolicy}
                </span>
                {product.warranty && (
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#141413]" />
                    {product.warranty}
                  </span>
                )}
              </div>
            </div>

            {/* Frequently Bought Together */}
            {bundlePartner && (
              <div className="p-4 rounded-xl border border-[#E5E2DC] bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#141413]">Frequently Bought Together</span>
                  <span className="text-xs font-mono-num text-[#B45309]">
                    Bundle: {formatPrice(product.priceKes + bundlePartner.priceKes, currency)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <ProductVisual product={bundlePartner} compact className="w-14 h-14 rounded-lg shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[#141413] truncate">{bundlePartner.name}</p>
                    <p className="text-[11px] text-[#57534E] font-mono-num">
                      {formatPrice(bundlePartner.priceKes, currency)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(product, selectedColor, selectedSize);
                      onAddToCart(bundlePartner, bundlePartner.colors[0]?.name || 'Standard', bundlePartner.sizes?.[0]);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F2F0EB] hover:bg-[#E7E5DF] text-xs font-medium text-[#141413] whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Both
                  </button>
                </div>
              </div>
            )}

            {/* Related Products */}
            {relatedProducts.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-medium text-[#57534E] mb-2">Related from {product.department}</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {relatedProducts.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectProduct(rel)}
                      className="text-left group rounded-lg border border-[#E5E2DC] bg-white p-2 hover:border-[#141413] transition-colors"
                    >
                      <ProductVisual product={rel} compact className="w-full aspect-square rounded mb-1.5" />
                      <p className="text-[11px] font-medium text-[#141413] truncate">{rel.name}</p>
                      <p className="text-[11px] font-mono-num text-[#57534E]">{formatPrice(rel.priceKes, currency)}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
