import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Camera,
  Sparkles,
  ShoppingBag,
  Star,
  Heart,
  Scale,
  SlidersHorizontal,
  ArrowUpRight,
  Globe,
  Check,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  CURRENCY_RATES,
  DEPARTMENT_DIRECTORY,
  INITIAL_CONFIG,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOTIONS,
  INITIAL_SELLERS,
} from './data/catalog';
import {
  CartItem,
  CurrencyCode,
  DeliveryAddress,
  DepartmentId,
  MarketplaceConfig,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  PromotionCampaign,
  SellerProfile,
  ThreeDModelType,
  WishlistCollection,
} from './types/marketplace';
import { formatPrice } from './utils/currency';
import { ProductVisual } from './components/ProductVisual';
import { ThreeProductStudio } from './components/ThreeProductStudio';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CompareDrawer } from './components/CompareDrawer';
import { AIAssistantModal } from './components/AIAssistantModal';
import { CartDrawer } from './components/CartDrawer';
import { PortalWorkspace } from './components/PortalWorkspace';

const HERO_IMAGE_URL = '/src/assets/images/hero_flagship_showcase_1796676667245.jpg';

const POPULAR_SEARCHES = [
  'Laptop under 100k',
  'Merino Trench',
  'Titanium ANC',
  'Botanical Serum',
  'Mirrorless Camera',
  'Silk Dress',
];

function fuzzyMatchScore(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase();
  if (!q) return 1;
  if (t.includes(q)) return 2;
  const tokens = q.split(/\s+/).filter(Boolean);
  let matched = 0;
  for (const tok of tokens) {
    if (t.includes(tok)) {
      matched += 1;
    } else if (tok.length >= 4) {
      // Simple typo tolerance: check if 3-char prefix or substring matches
      if (t.includes(tok.slice(0, -1)) || t.includes(tok.slice(1))) {
        matched += 0.7;
      }
    }
  }
  return matched / Math.max(1, tokens.length);
}

export default function App() {
  // Core marketplace state (hydrated from /api/marketplace/state)
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [sellers, setSellers] = useState<SellerProfile[]>(INITIAL_SELLERS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [promotions, setPromotions] = useState<PromotionCampaign[]>(INITIAL_PROMOTIONS);
  const [config, setConfig] = useState<MarketplaceConfig>(INITIAL_CONFIG);

  // Currency & localization
  const [currency, setCurrency] = useState<CurrencyCode>(CurrencyCode.KES);
  const [countryRegion, setCountryRegion] = useState<'Kenya' | 'East Africa' | 'Global'>('Kenya');

  // Discovery & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>(['Laptop', 'Botanical Serum']);
  const [activeDepartment, setActiveDepartment] = useState<DepartmentId>(DepartmentId.ALL);
  const [activeSubcategory, setActiveSubcategory] = useState<string>('All');
  const [curatedFilter, setCuratedFilter] = useState<'all' | 'trending' | 'new' | 'luxury' | 'under10k'>('all');
  const [originFilter, setOriginFilter] = useState<'All' | 'Kenya' | 'International'>('All');
  const [maxPriceKes, setMaxPriceKes] = useState<number>(200000);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest'>('featured');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  // Visual search state
  const visualInputRef = useRef<HTMLInputElement>(null);
  const [visualSearching, setVisualSearching] = useState(false);
  const [visualMatchResult, setVisualMatchResult] = useState<{ style: string; ids: string[] } | null>(null);

  // 3D Studio state
  const [studioModel, setStudioModel] = useState<ThreeDModelType>('headphones');
  const [studioColorHex, setStudioColorHex] = useState('#737880');

  // Shopping Bag, Saved, Compare, Wishlist, Addresses
  const [cart, setCart] = useState<CartItem[]>([
    { productId: 'prod-botanical-serum', quantity: 1, selectedColor: 'Amber Botanical (50ml + 30g)' },
  ]);
  const [savedForLater, setSavedForLater] = useState<CartItem[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>(['prod-titanium-anc', 'prod-dev-laptop-14']);
  const [wishlistCollections, setWishlistCollections] = useState<WishlistCollection[]>([
    { id: 'wl-fashion', name: 'Favourite Fashion', productIds: ['prod-camel-trench'] },
    { id: 'wl-tech', name: 'Electronics Wishlist', productIds: ['prod-titanium-anc', 'prod-dev-laptop-14'] },
    { id: 'wl-beauty', name: 'Beauty Essentials', productIds: ['prod-botanical-serum'] },
  ]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(['prod-camel-trench', 'prod-titanium-anc']);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([
    {
      id: 'addr-1',
      label: 'Nairobi Residence',
      recipient: 'Ashly Wochwada',
      phone: '+254 712 345 678',
      street: '14 Riverside Drive, Westlands',
      city: 'Nairobi',
      country: 'Kenya',
      isDefault: true,
    },
    {
      id: 'addr-2',
      label: 'London Studio',
      recipient: 'Ashly Wochwada',
      phone: '+44 7700 900123',
      street: '28 Redchurch Street, Shoreditch',
      city: 'London',
      country: 'United Kingdom',
    },
  ]);

  // Modals & Drawers
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  useEffect(() => {
    fetch('/api/marketplace/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.products) setProducts(data.products);
        if (data?.sellers) setSellers(data.sellers);
        if (data?.orders) setOrders(data.orders);
        if (data?.promotions) setPromotions(data.promotions);
        if (data?.config) setConfig(data.config);
      })
      .catch(() => {
        // Initial seed data already loaded
      });
  }, []);

  const openProductDetail = (product: Product) => {
    setInspectedProduct(product);
    setRecentlyViewedIds((prev) => [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 6));
  };

  const handleAddToCart = (product: Product, color?: string, size?: string) => {
    if (product.stock <= 0) return;
    const chosenColor = color || product.colors[0]?.name || 'Standard';
    const chosenSize = size || product.sizes?.[0];

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.selectedColor === chosenColor && i.selectedSize === chosenSize
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(product.stock, next[idx].quantity + 1) };
        return next;
      }
      return [...prev, { productId: product.id, quantity: 1, selectedColor: chosenColor, selectedSize: chosenSize }];
    });
    showToast(`Added ${product.name} to bag`);
  };

  const handleUpdateQty = (productId: string, color: string, size: string | undefined, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.selectedColor === color && item.selectedSize === size) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, color: string, size?: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.selectedColor === color && i.selectedSize === size))
    );
  };

  const handleMoveToSaved = (item: CartItem) => {
    handleRemoveCartItem(item.productId, item.selectedColor, item.selectedSize);
    setSavedForLater((prev) => [...prev, item]);
  };

  const handleMoveSavedToCart = (item: CartItem) => {
    setSavedForLater((prev) =>
      prev.filter((i) => !(i.productId === item.productId && i.selectedColor === item.selectedColor))
    );
    setCart((prev) => [...prev, item]);
  };

  const handleToggleWishlist = (productId: string, collectionId: string) => {
    setWishlistCollections((prev) =>
      prev.map((col) => {
        if (col.id !== collectionId) return col;
        const exists = col.productIds.includes(productId);
        return {
          ...col,
          productIds: exists
            ? col.productIds.filter((id) => id !== productId)
            : [...col.productIds, productId],
        };
      })
    );
    showToast('Updated wishlist collection');
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        showToast('Compare supports up to 3 items. Replaced oldest selection.');
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  };

  const handleVisualSearchFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVisualSearching(true);
    try {
      const reader = new FileReader();
      const base64: string = await new Promise((resolve, reject) => {
        reader.onload = () => {
          const result = String(reader.result || '');
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/ai/visual-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type || 'image/jpeg' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Visual search failed');
      setVisualMatchResult({ style: data.detectedStyle, ids: data.matchedProductIds || [] });
      document.getElementById('departments')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Visual search failed');
    } finally {
      setVisualSearching(false);
      e.target.value = '';
    }
  };

  // Server mutations
  const handleCompleteOrder = async (payload: {
    customerName: string;
    customerEmail: string;
    address: DeliveryAddress;
    paymentMethod: PaymentMethod;
    mpesaPhone?: string;
    cardLast4?: string;
    currency: CurrencyCode;
    promoCode?: string;
    items: CartItem[];
  }): Promise<OrderRecord> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Checkout failed.');
    setOrders((prev) => [data.order, ...prev]);
    if (data.products) setProducts(data.products);
    if (data.sellers) setSellers(data.sellers);
    setCart([]);
    return data.order as OrderRecord;
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast(`Order ${orderId} updated to ${status}`);
    }
  };

  const handleSubmitReview = async (
    productId: string,
    payload: { author: string; location: string; rating: number; title: string; comment: string }
  ) => {
    const res = await fetch(`/api/products/${productId}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => prev.map((p) => (p.id === productId ? data.product : p)));
      setInspectedProduct(data.product);
      showToast('Verified review published');
    }
  };

  const handleMarkHelpful = async (productId: string, reviewId: string) => {
    const res = await fetch(`/api/products/${productId}/reviews/${reviewId}/helpful`, {
      method: 'POST',
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => prev.map((p) => (p.id === productId ? data.product : p)));
      setInspectedProduct(data.product);
    }
  };

  const handleAskQuestion = async (productId: string, author: string, question: string) => {
    const res = await fetch(`/api/products/${productId}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, question }),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => prev.map((p) => (p.id === productId ? data.product : p)));
      setInspectedProduct(data.product);
    }
  };

  const handleCreateProduct = async (payload: Partial<Product>) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => [data.product, ...prev]);
      showToast(`Published ${data.product.name}`);
    }
  };

  const handleUpdateProduct = async (productId: string, updates: Partial<Product>) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      setProducts((prev) => prev.map((p) => (p.id === productId ? data.product : p)));
      showToast('Updated product listing');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const res = await fetch(`/api/products/${productId}`, { method: 'DELETE' });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast('Listing removed by moderation');
    }
  };

  const handleRegisterSeller = async (payload: { name: string; location: string; country: string; specialty: string }) => {
    const res = await fetch('/api/sellers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.seller) {
      setSellers((prev) => [data.seller, ...prev]);
      showToast(`Application submitted for ${data.seller.name}`);
    }
  };

  const handleUpdateSellerAdmin = async (sellerId: string, updates: Partial<SellerProfile>) => {
    const res = await fetch(`/api/admin/sellers/${sellerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok && data.seller) {
      setSellers((prev) => prev.map((s) => (s.id === sellerId ? data.seller : s)));
      showToast(`Updated seller ${data.seller.name}`);
    }
  };

  const handleUpdateConfig = async (updates: Partial<MarketplaceConfig>) => {
    const res = await fetch('/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok && data.config) {
      setConfig(data.config);
      showToast('Marketplace fee policy updated');
    }
  };

  const activeDepartmentObj = DEPARTMENT_DIRECTORY.find((d) => d.id === activeDepartment);

  // Filtered & sorted products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim();
    const list = products.filter((p) => {
      if (visualMatchResult && visualMatchResult.ids.length > 0 && !visualMatchResult.ids.includes(p.id)) {
        return false;
      }
      if (activeDepartment !== DepartmentId.ALL && p.department !== activeDepartment) return false;
      if (activeSubcategory !== 'All' && p.subCategory !== activeSubcategory) return false;
      if (curatedFilter === 'trending' && !p.isTrending) return false;
      if (curatedFilter === 'new' && !p.isNewArrival) return false;
      if (curatedFilter === 'luxury' && !p.isLuxury) return false;
      if (curatedFilter === 'under10k' && p.priceKes > 10000) return false;
      if (originFilter !== 'All' && p.origin !== originFilter) return false;
      if (p.priceKes > maxPriceKes) return false;
      if (p.rating < minRating) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.subCategory} ${p.department} ${p.material} ${p.sellerName} ${p.shortDescription}`;
        if (fuzzyMatchScore(q, hay) < 0.45) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceKes - b.priceKes);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceKes - a.priceKes);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    if (sortBy === 'newest') return [...list].sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0));
    return list;
  }, [
    products,
    visualMatchResult,
    activeDepartment,
    activeSubcategory,
    curatedFilter,
    originFilter,
    maxPriceKes,
    minRating,
    searchQuery,
    sortBy,
  ]);

  const autocompleteMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => `${p.name} ${p.brand} ${p.subCategory}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [searchQuery, products]);

  const totalBagCount = cart.reduce((s, i) => s + i.quantity, 0);
  const comparedProducts = products.filter((p) => compareIds.includes(p.id));
  const activeStudioProduct = products.find((p) => p.threeDModel === studioModel);

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#141413]">
      {/* Slim Dismissible Campaign Strip (<= 40px) */}
      {!bannerDismissed && (
        <div className="h-9 bg-[#141413] text-[#FAFAF8] px-4 flex items-center justify-between text-xs">
          <div className="w-6" />
          <p className="truncate text-center">
            {config.activeCampaign} · Use <span className="font-mono-num font-semibold">KORA10</span> for 10% off
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="p-1 text-[#A8A29E] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Bar Contract: Strict 1-row, 3-zone header separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 border-b border-[#E5E2DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          >
            KORA
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            <a href="#top" className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Discover
            </a>
            <a href="#departments" className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Departments
            </a>
            <a href="#studio" className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              3D Studio
            </a>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Compare ({compareIds.length})
            </button>
            <a href="#portals" className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Portals
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium hover:bg-[#292926] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="font-mono-num">Bag ({totalBagCount})</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* HERO SECTION (Split Editorial Layout) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Copy & Search Discovery */}
            <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-6">
              <div className="space-y-4">
                <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">
                  Nairobi · Copenhagen · Kyoto · Global Marketplace
                </p>
                <h1
                  className="font-display font-medium text-[#141413] leading-[1.06] tracking-tight text-balance"
                  style={{ fontSize: 'clamp(2.4rem, 4.2vw, 3.75rem)' }}
                >
                  Everything You Love. All in One Place.
                </h1>
                <p className="text-base text-[#44403C] leading-relaxed max-w-xl">
                  Discover fashion, technology, beauty and lifestyle essentials from verified brands and independent sellers across Kenya and around the world.
                </p>
              </div>

              {/* Prominent Search + Visual Search + Concierge */}
              <div className="space-y-3">
                <div className="relative">
                  <div className="flex items-center rounded-xl bg-white border border-[#E5E2DC] focus-within:border-[#141413] transition-colors p-1.5 shadow-sm">
                    <Search className="w-4 h-4 text-[#78716C] ml-3 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setVisualMatchResult(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && searchQuery.trim()) {
                          setSearchHistory((prev) =>
                            [searchQuery.trim(), ...prev.filter((h) => h !== searchQuery.trim())].slice(0, 5)
                          );
                          document.getElementById('departments')?.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      placeholder="Search clothing, laptops, skincare, brands, or SKU..."
                      className="flex-1 px-3 py-2 text-sm bg-transparent focus:outline-none min-w-0"
                    />
                    <input
                      ref={visualInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleVisualSearchFile}
                    />
                    <button
                      type="button"
                      onClick={() => visualInputRef.current?.click()}
                      disabled={visualSearching}
                      title="Visual Search by Photo"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#44403C] hover:bg-[#F2F0EB] whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{visualSearching ? 'Matching...' : 'Visual Search'}</span>
                    </button>
                  </div>

                  {/* Autocomplete & Search History Dropdown */}
                  {searchFocused && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl bg-white border border-[#E5E2DC] shadow-xl p-3 space-y-2.5">
                      {autocompleteMatches.length > 0 ? (
                        <div className="space-y-1">
                          <p className="text-[11px] uppercase tracking-wider text-[#78716C] px-2">Matching Products</p>
                          {autocompleteMatches.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onMouseDown={() => openProductDetail(m)}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F2F0EB] text-left text-xs"
                            >
                              <span className="font-medium text-[#141413] truncate">{m.name}</span>
                              <span className="font-mono-num text-[#57534E] ml-3 shrink-0">
                                {formatPrice(m.priceKes, currency)}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-[11px] uppercase tracking-wider text-[#78716C]">Popular & Recent Searches</p>
                          <div className="flex flex-wrap gap-1.5">
                            {[...searchHistory, ...POPULAR_SEARCHES].slice(0, 6).map((term) => (
                              <button
                                key={term}
                                type="button"
                                onMouseDown={() => {
                                  setSearchQuery(term);
                                  document.getElementById('departments')?.scrollIntoView({ behavior: 'smooth' });
                                }}
                                className="px-2.5 py-1 rounded-md bg-[#F2F0EB] text-xs text-[#44403C] hover:text-[#141413]"
                              >
                                {term}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#departments"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#141413] text-[#FAFAF8] text-sm font-medium hover:bg-[#292926] transition-colors whitespace-nowrap"
                  >
                    Shop All Departments
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setAiOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-sm font-medium text-[#141413] hover:bg-[#E7E5DF] transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 text-[#B45309]" />
                    Ask AI Concierge
                  </button>
                </div>
              </div>
            </div>

            {/* Right Architectural Flagship Visual */}
            <div className="lg:col-span-6">
              <div className="relative w-full h-full min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#E5E2DC] bg-[#ECEAE4]">
                <img
                  src={HERO_IMAGE_URL}
                  alt="KORA Flagship Concept Store featuring curated leather goods, wireless audio hardware, and amber skincare"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-6 flex items-end justify-between">
                  <div className="text-[#FAFAF8]">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#D6D3D1]">
                      Equinox Global Showcase
                    </p>
                    <p className="font-display text-2xl">
                      Curated African & International Houses
                    </p>
                  </div>
                  <a
                    href="#studio"
                    className="px-3.5 py-2 rounded-lg bg-[#FAFAF8] text-[#141413] text-xs font-medium whitespace-nowrap hover:bg-[#F2F0EB]"
                  >
                    Launch 3D Studio
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Workspace Utility Strip (below hero split) */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC]">
            <div className="flex items-center justify-between gap-3 px-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
                <Globe className="w-3.5 h-3.5" />
                Currency
              </span>
              <select
                aria-label="Display currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="px-2.5 py-1.5 rounded-md bg-white border border-[#E5E2DC] text-xs font-mono-num font-medium text-[#141413]"
              >
                {Object.values(CurrencyCode).map((c) => (
                  <option key={c} value={c}>
                    {c} — {CURRENCY_RATES[c].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 px-2">
              <span className="text-xs text-[#57534E]">Shipping Region</span>
              <select
                aria-label="Shipping region"
                value={countryRegion}
                onChange={(e) => setCountryRegion(e.target.value as 'Kenya' | 'East Africa' | 'Global')}
                className="px-2.5 py-1.5 rounded-md bg-white border border-[#E5E2DC] text-xs font-medium text-[#141413]"
              >
                <option value="Kenya">Kenya (M-Pesa · Same-Day)</option>
                <option value="East Africa">East Africa (2-4 Days)</option>
                <option value="Global">International (DHL Express)</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 px-2">
              <span className="text-xs text-[#57534E]">Seasonal Offer</span>
              <span className="text-xs font-mono-num font-semibold text-[#B45309]">
                NAIROBI20 · 20% Off
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-2">
              <span className="text-xs text-[#57534E]">Side-by-Side</span>
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="text-xs font-medium text-[#141413] underline underline-offset-4 hover:text-[#B45309]"
              >
                Compare {compareIds.length} Selected
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 1: DEPARTMENTS & CATALOGUE DISCOVERY */}
        <section id="departments" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E5E2DC]">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">
                Multi-Vendor Directory · {filteredProducts.length} Items
              </p>
              <h2 className="font-display text-3xl sm:text-4xl text-[#141413] mt-1">
                {activeDepartmentObj?.name || 'All Departments'}
              </h2>
            </div>

            {/* Curated Collection Tabs + Filter Drawer Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC]">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'trending' as const, label: 'Trending' },
                  { id: 'new' as const, label: 'New Arrivals' },
                  { id: 'luxury' as const, label: 'Luxury Finds' },
                  { id: 'under10k' as const, label: 'Under 10k' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCuratedFilter(c.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      curatedFilter === c.id ? 'bg-white text-[#141413] shadow-sm' : 'text-[#57534E] hover:text-[#141413]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowFiltersPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium whitespace-nowrap ${
                  showFiltersPanel
                    ? 'border-[#141413] bg-[#141413] text-[#FAFAF8]'
                    : 'border-[#E5E2DC] bg-white text-[#141413]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters & Sort
              </button>
            </div>
          </div>

          {/* 8 Department Switcher */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4">
            {DEPARTMENT_DIRECTORY.map((dept) => (
              <button
                key={dept.id}
                type="button"
                onClick={() => {
                  setActiveDepartment(dept.id);
                  setActiveSubcategory('All');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeDepartment === dept.id
                    ? 'bg-[#141413] text-[#FAFAF8]'
                    : 'bg-[#F2F0EB] text-[#44403C] hover:bg-[#E7E5DF]'
                }`}
              >
                {dept.shortLabel}
              </button>
            ))}
          </div>

          {/* Subcategory Switcher when a department is chosen */}
          {activeDepartmentObj && activeDepartmentObj.subcategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 text-xs">
              <button
                type="button"
                onClick={() => setActiveSubcategory('All')}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
                  activeSubcategory === 'All'
                    ? 'bg-[#141413]/10 text-[#141413] font-semibold'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                All {activeDepartmentObj.shortLabel}
              </button>
              {activeDepartmentObj.subcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setActiveSubcategory(sub)}
                  className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
                    activeSubcategory === sub
                      ? 'bg-[#141413]/10 text-[#141413] font-semibold'
                      : 'text-[#57534E] hover:text-[#141413]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}

          {/* Visual Search Active Banner */}
          {visualMatchResult && (
            <div className="mb-6 p-4 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] flex items-center justify-between text-xs">
              <span>
                Visual Search matched: <strong>{visualMatchResult.style}</strong> ({visualMatchResult.ids.length} items)
              </span>
              <button
                type="button"
                onClick={() => setVisualMatchResult(null)}
                className="underline text-[#141413] font-medium"
              >
                Clear Visual Filter
              </button>
            </div>
          )}

          {/* Collapsible Advanced Filters & Sort */}
          {showFiltersPanel && (
            <div className="mb-6 p-5 rounded-xl bg-white border border-[#E5E2DC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
              <label className="space-y-2">
                <span className="flex justify-between text-[#57534E]">
                  <span>Max Price</span>
                  <span className="font-mono-num text-[#141413] font-medium">{formatPrice(maxPriceKes, currency)}</span>
                </span>
                <input
                  type="range"
                  min={3000}
                  max={200000}
                  step={1000}
                  value={maxPriceKes}
                  onChange={(e) => setMaxPriceKes(Number(e.target.value))}
                  className="w-full accent-[#141413]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-[#57534E]">Seller Origin</span>
                <select
                  value={originFilter}
                  onChange={(e) => setOriginFilter(e.target.value as 'All' | 'Kenya' | 'International')}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC]"
                >
                  <option value="All">Kenya & International</option>
                  <option value="Kenya">Made / Stocked in Kenya</option>
                  <option value="International">International Brands</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-[#57534E]">Minimum Rating</span>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC]"
                >
                  <option value={0}>All Ratings</option>
                  <option value={4.8}>4.8+ Stars</option>
                  <option value={4.9}>4.9+ Stars</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-[#57534E]">Sort Results</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC]"
                >
                  <option value="featured">Featured Curation</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="newest">Newest Arrivals</option>
                </select>
              </label>
            </div>
          )}

          {/* 3-Column Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center rounded-xl border border-[#E5E2DC] bg-white space-y-3">
              <p className="text-sm font-medium text-[#141413]">No products match your current filter selection.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveDepartment(DepartmentId.ALL);
                  setActiveSubcategory('All');
                  setCuratedFilter('all');
                  setOriginFilter('All');
                  setMaxPriceKes(200000);
                  setMinRating(0);
                  setVisualMatchResult(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredProducts.map((product) => {
                const isWishlisted = wishlistCollections.some((c) => c.productIds.includes(product.id));
                const isCompared = compareIds.includes(product.id);
                return (
                  <motion.article
                    key={product.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="group rounded-xl bg-white border border-[#E5E2DC] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => openProductDetail(product)}
                      className="text-left block w-full focus:outline-none"
                    >
                      <ProductVisual product={product} className="w-full aspect-[4/3]" />
                    </button>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        {/* Clean unboxed metadata with typographic separator */}
                        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[#57534E]">
                          <span className="truncate">
                            {product.brand} · {product.origin}
                          </span>
                          {product.featuredTag && (
                            <span className="text-[#B45309] font-semibold shrink-0">
                              {product.featuredTag}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openProductDetail(product)}
                          className="text-left block w-full"
                        >
                          <h3 className="text-base font-semibold text-[#141413] leading-snug group-hover:underline">
                            {product.name}
                          </h3>
                        </button>

                        <p className="text-xs text-[#57534E] line-clamp-2">{product.shortDescription}</p>
                      </div>

                      <div className="space-y-3 pt-2 border-t border-[#E5E2DC]">
                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono-num text-[15px] font-semibold text-[#141413]">
                              {formatPrice(product.priceKes, currency)}
                            </span>
                            {product.originalPriceKes && (
                              <span className="font-mono-num text-xs text-[#78716C] line-through">
                                {formatPrice(product.originalPriceKes, currency)}
                              </span>
                            )}
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-mono-num text-[#44403C]">
                            <Star className="w-3.5 h-3.5 fill-[#B45309] text-[#B45309]" />
                            {product.rating.toFixed(1)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={product.stock === 0}
                            onClick={() => handleAddToCart(product)}
                            className="flex-1 py-2.5 px-4 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium hover:bg-[#292926] disabled:opacity-40 transition-colors"
                          >
                            {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Save ${product.name} to wishlist`}
                            onClick={() => handleToggleWishlist(product.id, wishlistCollections[0].id)}
                            className={`p-2.5 rounded-lg border transition-colors ${
                              isWishlisted
                                ? 'border-[#B45309] bg-[#FEF3C7]/40 text-[#B45309]'
                                : 'border-[#E5E2DC] text-[#57534E] hover:text-[#141413]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Compare ${product.name}`}
                            onClick={() => handleToggleCompare(product.id)}
                            className={`p-2.5 rounded-lg border transition-colors ${
                              isCompared
                                ? 'border-[#141413] bg-[#141413] text-[#FAFAF8]'
                                : 'border-[#E5E2DC] text-[#57534E] hover:text-[#141413]'
                            }`}
                          >
                            <Scale className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION 2: INTERACTIVE 3D WEBGL PRODUCT STUDIO */}
        <section id="studio" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E5E2DC]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">
                Interactive WebGL Inspection
              </p>
              <h2 className="font-display text-3xl sm:text-4xl text-[#141413] mt-1">
                360° Product Atelier & Exploded Engineering View
              </h2>
            </div>

            {activeStudioProduct && (
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-[#57534E]">{activeStudioProduct.brand}</p>
                  <p className="text-sm font-semibold text-[#141413]">
                    {activeStudioProduct.name} ·{' '}
                    <span className="font-mono-num">{formatPrice(activeStudioProduct.priceKes, currency)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openProductDetail(activeStudioProduct)}
                  className="px-4 py-2.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium whitespace-nowrap hover:bg-[#292926]"
                >
                  Inspect & Buy
                </button>
              </div>
            )}
          </div>

          <ThreeProductStudio
            activeModel={studioModel}
            onSelectModel={setStudioModel}
            activeColorHex={studioColorHex}
            onSelectColorHex={setStudioColorHex}
          />
        </section>

        {/* SECTION 3: CUSTOMER, SELLER & ADMIN PORTALS */}
        <PortalWorkspace
          products={products}
          sellers={sellers}
          orders={orders}
          config={config}
          currency={currency}
          addresses={addresses}
          wishlistCollections={wishlistCollections}
          recentlyViewedIds={recentlyViewedIds}
          onInspectProduct={openProductDetail}
          onAddAddress={(addr) => {
            setAddresses((prev) => [...prev, { ...addr, id: `addr-${Date.now()}` }]);
            showToast('Delivery address saved');
          }}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onCreateProduct={handleCreateProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onRegisterSeller={handleRegisterSeller}
          onUpdateSellerAdmin={handleUpdateSellerAdmin}
          onUpdateConfig={handleUpdateConfig}
        />
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-[#E5E2DC] bg-[#F2F0EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#57534E]">
          <div>
            <span className="font-display text-xl font-semibold text-[#141413]">KORA</span>
            <p className="mt-1">Nairobi · London · Kyoto · Multi-Vendor Global Commerce</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#departments" className="hover:text-[#141413]">Departments</a>
            <a href="#studio" className="hover:text-[#141413]">3D Studio</a>
            <a href="#portals" className="hover:text-[#141413]">Seller Portal</a>
            <button type="button" onClick={() => setAiOpen(true)} className="hover:text-[#141413]">
              AI Shopping Concierge
            </button>
          </div>
          <p>© 2026 KORA Marketplace. M-Pesa & International Card Protected.</p>
        </div>
      </footer>

      {/* Modals & Drawers */}
      {inspectedProduct && (
        <ProductDetailModal
          product={inspectedProduct}
          allProducts={products}
          currency={currency}
          wishlistCollections={wishlistCollections}
          isCompared={compareIds.includes(inspectedProduct.id)}
          onClose={() => setInspectedProduct(null)}
          onAddToCart={handleAddToCart}
          onToggleWishlist={handleToggleWishlist}
          onToggleCompare={handleToggleCompare}
          onSelectProduct={(p) => openProductDetail(p)}
          onSubmitReview={handleSubmitReview}
          onMarkHelpful={handleMarkHelpful}
          onAskQuestion={handleAskQuestion}
        />
      )}

      {cartOpen && (
        <CartDrawer
          items={cart}
          savedForLater={savedForLater}
          products={products}
          currency={currency}
          addresses={addresses}
          promotions={promotions}
          config={config}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveCartItem}
          onMoveToSaved={handleMoveToSaved}
          onMoveSavedToCart={handleMoveSavedToCart}
          onCompleteOrder={handleCompleteOrder}
          onTrackOrder={() => {
            document.getElementById('portals')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {compareOpen && (
        <CompareDrawer
          products={comparedProducts}
          currency={currency}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onAddToCart={(p) => handleAddToCart(p)}
          onInspect={(p) => {
            setCompareOpen(false);
            openProductDetail(p);
          }}
        />
      )}

      {aiOpen && (
        <AIAssistantModal
          products={products}
          currency={currency}
          onClose={() => setAiOpen(false)}
          onInspectProduct={(p) => {
            setAiOpen(false);
            openProductDetail(p);
          }}
          onAddToCart={(p) => handleAddToCart(p)}
        />
      )}

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium shadow-lg"
        >
          <Check className="w-3.5 h-3.5 text-[#F59E0B]" />
          {toastMessage}
        </div>
      )}
    </div>
  );
}
