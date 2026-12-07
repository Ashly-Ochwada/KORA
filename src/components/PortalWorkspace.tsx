import React, { useState } from 'react';
import {
  Package,
  Store,
  Shield,
  Plus,
  Check,
  X,
  RotateCcw,
  Trash2,
  MapPin,
  Heart,
} from 'lucide-react';
import {
  CurrencyCode,
  DeliveryAddress,
  DepartmentId,
  MarketplaceConfig,
  OrderRecord,
  OrderStatus,
  Product,
  SellerProfile,
  VisualMotif,
  WishlistCollection,
} from '../types/marketplace';
import { DEPARTMENT_DIRECTORY } from '../data/catalog';
import { formatPrice } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface PortalWorkspaceProps {
  products: Product[];
  sellers: SellerProfile[];
  orders: OrderRecord[];
  config: MarketplaceConfig;
  currency: CurrencyCode;
  addresses: DeliveryAddress[];
  wishlistCollections: WishlistCollection[];
  recentlyViewedIds: string[];
  onInspectProduct: (product: Product) => void;
  onAddAddress: (addr: Omit<DeliveryAddress, 'id'>) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onCreateProduct: (payload: Partial<Product>) => Promise<void>;
  onUpdateProduct: (productId: string, updates: Partial<Product>) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onRegisterSeller: (payload: { name: string; location: string; country: string; specialty: string }) => Promise<void>;
  onUpdateSellerAdmin: (sellerId: string, updates: Partial<SellerProfile>) => Promise<void>;
  onUpdateConfig: (updates: Partial<MarketplaceConfig>) => Promise<void>;
}

const ORDER_STEPS: OrderStatus[] = [
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.DISPATCHED,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.DELIVERED,
];

export const PortalWorkspace: React.FC<PortalWorkspaceProps> = ({
  products,
  sellers,
  orders,
  config,
  currency,
  addresses,
  wishlistCollections,
  recentlyViewedIds,
  onInspectProduct,
  onAddAddress,
  onUpdateOrderStatus,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onRegisterSeller,
  onUpdateSellerAdmin,
  onUpdateConfig,
}) => {
  const [activePortal, setActivePortal] = useState<'customer' | 'seller' | 'admin'>('customer');

  // Customer address form
  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Nairobi');
  const [addrCountry, setAddrCountry] = useState('Kenya');
  const [addrPhone, setAddrPhone] = useState('');

  // Seller state
  const approvedSellers = sellers.filter((s) => s.status === 'Approved');
  const [activeSellerId, setActiveSellerId] = useState(approvedSellers[0]?.id || sellers[0]?.id || '');
  const [newProdName, setNewProdName] = useState('');
  const [newProdDept, setNewProdDept] = useState<DepartmentId>(DepartmentId.FASHION);
  const [newProdSub, setNewProdSub] = useState("Women's Dresses & Coats");
  const [newProdPrice, setNewProdPrice] = useState('12500');
  const [newProdStock, setNewProdStock] = useState('15');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdMotif, setNewProdMotif] = useState<VisualMotif>('dress');
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Register seller form
  const [regStoreName, setRegStoreName] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regCountry, setRegCountry] = useState('Kenya');
  const [regSpecialty, setRegSpecialty] = useState('');

  // Admin commission & config form
  const [vatRate, setVatRate] = useState(String(config.vatRatePercent));
  const [freeShipThreshold, setFreeShipThreshold] = useState(String(config.freeShippingThresholdKes));
  const [defaultCommission, setDefaultCommission] = useState(String(config.defaultCommissionRate));

  const activeSeller = sellers.find((s) => s.id === activeSellerId) || sellers[0];
  const sellerProducts = products.filter((p) => p.sellerId === activeSeller?.id);
  const totalGmvKes = sellers.reduce((sum, s) => sum + s.totalSalesKes, 0);
  const totalCommissionKes = sellers.reduce(
    (sum, s) => sum + Math.round((s.totalSalesKes * s.commissionRate) / 100),
    0
  );

  const handleAddAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim()) return;
    onAddAddress({
      label: addrLabel || 'Saved Address',
      recipient: 'Ashly Wochwada',
      phone: addrPhone || '+254 712 345 678',
      street: addrStreet,
      city: addrCity,
      country: addrCountry,
    });
    setAddrLabel('');
    setAddrStreet('');
    setAddrPhone('');
  };

  const handleUploadProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim() || !activeSeller) return;
    setCreatingProduct(true);
    try {
      await onCreateProduct({
        name: newProdName,
        brand: activeSeller.name,
        sellerId: activeSeller.id,
        department: newProdDept,
        subCategory: newProdSub,
        priceKes: Number(newProdPrice) || 5000,
        stock: Number(newProdStock) || 10,
        shortDescription: newProdDesc || `Crafted release from ${activeSeller.name}.`,
        description: newProdDesc || `Curated storefront listing from ${activeSeller.name} in ${activeSeller.location}.`,
        visualMotif: newProdMotif,
      });
      setNewProdName('');
      setNewProdDesc('');
    } finally {
      setCreatingProduct(false);
    }
  };

  return (
    <section id="portals" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-[#E5E2DC]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#57534E]">
            Account, Multi-Vendor & Administration
          </p>
          <h2 className="font-display text-3xl sm:text-4xl text-[#141413] mt-1">
            Customer, Seller & Marketplace Portals
          </h2>
        </div>

        {/* Segmented Portal Switcher */}
        <div className="inline-flex p-1 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] self-start">
          {[
            { id: 'customer' as const, label: 'Customer Account', icon: Package },
            { id: 'seller' as const, label: 'Seller Studio', icon: Store },
            { id: 'admin' as const, label: 'Marketplace Admin', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePortal(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activePortal === tab.id
                    ? 'bg-[#141413] text-[#FAFAF8]'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. CUSTOMER DASHBOARD */}
      {activePortal === 'customer' && (
        <div className="space-y-10">
          {/* Profile Summary Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Account Holder</p>
              <p className="text-base font-semibold text-[#141413] mt-1">Ashly Wochwada</p>
              <p className="text-xs text-[#57534E] mt-0.5">ashlywochwada@gmail.com</p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Active & Past Orders</p>
              <p className="font-mono-num text-2xl font-semibold text-[#141413] mt-1">{orders.length}</p>
              <p className="text-xs text-[#57534E] mt-0.5">Live Nairobi & Global Tracking</p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Loyalty Points</p>
              <p className="font-mono-num text-2xl font-semibold text-[#B45309] mt-1">2,450 pts</p>
              <p className="text-xs text-[#57534E] mt-0.5">Referral: ASHLY-KORA-10</p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Saved Wishlist Items</p>
              <p className="font-mono-num text-2xl font-semibold text-[#141413] mt-1">
                {wishlistCollections.reduce((s, c) => s + c.productIds.length, 0)}
              </p>
              <p className="text-xs text-[#57534E] mt-0.5">{wishlistCollections.length} curated collections</p>
            </div>
          </div>

          {/* Orders & Delivery Tracking */}
          <div className="space-y-4">
            <h3 className="font-display text-2xl text-[#141413]">Order History & Live Delivery Tracking</h3>
            <div className="space-y-4">
              {orders.map((order) => {
                const stepIdx = ORDER_STEPS.indexOf(order.status);
                return (
                  <div key={order.id} className="p-5 rounded-xl bg-white border border-[#E5E2DC] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E2DC]">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                        <span className="font-mono-num font-semibold text-[#141413]">{order.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{order.trackingNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.carrier}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.paymentMethod}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-[#141413]">
                          Status: {order.status}
                        </span>
                        <span className="font-mono-num text-sm font-semibold text-[#141413]">
                          {formatPrice(order.totalKes, currency)}
                        </span>
                      </div>
                    </div>

                    {/* Stepper */}
                    {order.status !== OrderStatus.CANCELLED && order.status !== OrderStatus.RETURN_REQUESTED && (
                      <div className="grid grid-cols-5 gap-2">
                        {ORDER_STEPS.map((st, idx) => {
                          const reached = stepIdx >= idx;
                          return (
                            <div key={st} className="flex flex-col gap-1">
                              <div className={`h-1.5 rounded-full ${reached ? 'bg-[#141413]' : 'bg-[#E5E2DC]'}`} />
                              <span className={`text-[11px] ${reached ? 'text-[#141413] font-medium' : 'text-[#78716C]'}`}>
                                {st}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="text-[#44403C]">
                        Delivering to <strong>{order.address.street}, {order.address.city}</strong> · ETA {order.estimatedDelivery}
                      </div>
                      <div className="flex items-center gap-2">
                        {(order.status === OrderStatus.CONFIRMED || order.status === OrderStatus.PROCESSING) && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, OrderStatus.CANCELLED)}
                            className="px-3 py-1.5 rounded-lg border border-[#E5E2DC] text-[#57534E] hover:text-red-700"
                          >
                            Cancel Order
                          </button>
                        )}
                        {order.status === OrderStatus.DELIVERED && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, OrderStatus.RETURN_REQUESTED)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E2DC] text-[#141413] hover:bg-[#F2F0EB]"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Request Return
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Wishlist Collections & Saved Addresses */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-display text-2xl text-[#141413]">Wishlist Collections</h3>
              <div className="space-y-4">
                {wishlistCollections.map((col) => {
                  const colProducts = products.filter((p) => col.productIds.includes(p.id));
                  return (
                    <div key={col.id} className="p-4 rounded-xl bg-white border border-[#E5E2DC] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413]">
                          <Heart className="w-3.5 h-3.5 text-[#B45309]" />
                          {col.name}
                        </span>
                        <span className="text-xs font-mono-num text-[#57534E]">{colProducts.length} items</span>
                      </div>
                      {colProducts.length === 0 ? (
                        <p className="text-xs text-[#78716C]">No items saved in this collection yet.</p>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {colProducts.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => onInspectProduct(p)}
                              className="text-left group rounded-lg border border-[#E5E2DC] p-2 hover:border-[#141413]"
                            >
                              <ProductVisual product={p} compact className="w-full aspect-square rounded mb-1.5" />
                              <p className="text-xs font-medium text-[#141413] truncate">{p.name}</p>
                              <p className="text-[11px] font-mono-num text-[#57534E]">
                                {formatPrice(p.priceKes, currency)}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {recentlyViewedIds.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-semibold text-[#57534E] mb-2">Recently Viewed</p>
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {recentlyViewedIds.map((rid) => {
                      const p = products.find((item) => item.id === rid);
                      if (!p) return null;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onInspectProduct(p)}
                          className="shrink-0 w-36 text-left p-2 rounded-lg bg-white border border-[#E5E2DC] hover:border-[#141413]"
                        >
                          <p className="text-xs font-medium text-[#141413] truncate">{p.name}</p>
                          <p className="text-[11px] font-mono-num text-[#57534E]">
                            {formatPrice(p.priceKes, currency)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h3 className="font-display text-2xl text-[#141413]">Saved Delivery Addresses</h3>
              <div className="space-y-3">
                {addresses.map((addr) => (
                  <div key={addr.id} className="p-4 rounded-xl bg-white border border-[#E5E2DC] text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#141413]">
                        <MapPin className="w-3.5 h-3.5 text-[#B45309]" />
                        {addr.label}
                      </span>
                      {addr.isDefault && <span className="text-[#57534E]">Default</span>}
                    </div>
                    <p className="text-[#44403C]">{addr.street}</p>
                    <p className="text-[#57534E]">
                      {addr.city}, {addr.country} · {addr.phone}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddr} className="p-4 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] space-y-2.5">
                <p className="text-xs font-semibold text-[#141413]">Add New Delivery Address</p>
                <input
                  type="text"
                  placeholder="Label (e.g. Kilimani Studio)"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Street & Apartment"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Country"
                    value={addrCountry}
                    onChange={(e) => setAddrCountry(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  />
                </div>
                <input
                  type="tel"
                  placeholder="Phone (+254...)"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium"
                >
                  Save Address
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 2. SELLER DASHBOARD */}
      {activePortal === 'seller' && (
        <div className="space-y-8">
          {/* Seller Selector & KPIs */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl bg-white border border-[#E5E2DC]">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#57534E] mb-1">
                Active Seller Storefront
              </label>
              <select
                value={activeSeller?.id}
                onChange={(e) => setActiveSellerId(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-sm font-medium text-[#141413]"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.location}) — {s.status}
                  </option>
                ))}
              </select>
            </div>
            {activeSeller && (
              <div className="grid grid-cols-3 gap-6 text-right">
                <div>
                  <p className="text-[11px] text-[#57534E]">Gross Sales</p>
                  <p className="font-mono-num text-lg font-semibold text-[#141413]">
                    {formatPrice(activeSeller.totalSalesKes, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#57534E]">Commission</p>
                  <p className="font-mono-num text-lg font-semibold text-[#141413]">
                    {activeSeller.commissionRate}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#57534E]">Live Listings</p>
                  <p className="font-mono-num text-lg font-semibold text-[#141413]">
                    {sellerProducts.length}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Upload Product + Register Seller */}
            <div className="lg:col-span-5 space-y-6">
              <form onSubmit={handleUploadProduct} className="p-5 rounded-xl bg-white border border-[#E5E2DC] space-y-3">
                <h3 className="font-display text-2xl text-[#141413]">Publish New Product</h3>
                <input
                  type="text"
                  required
                  placeholder="Product title"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={newProdDept}
                    onChange={(e) => setNewProdDept(e.target.value as DepartmentId)}
                    className="px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs"
                  >
                    {DEPARTMENT_DIRECTORY.filter((d) => d.id !== DepartmentId.ALL).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Subcategory"
                    value={newProdSub}
                    onChange={(e) => setNewProdSub(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    required
                    min={100}
                    placeholder="Price (KES)"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs font-mono-num"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="Stock"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs font-mono-num"
                  />
                  <select
                    value={newProdMotif}
                    onChange={(e) => setNewProdMotif(e.target.value as VisualMotif)}
                    className="px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs"
                  >
                    <option value="dress">Apparel / Dress</option>
                    <option value="handbag">Handbag / Tote</option>
                    <option value="laptop">Laptop / Tech</option>
                    <option value="serum">Skincare Serum</option>
                    <option value="watch">Watch</option>
                    <option value="kettle">Home Object</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Short editorial description..."
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAF8] border border-[#E5E2DC] text-xs"
                />
                <button
                  type="submit"
                  disabled={creatingProduct}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium hover:bg-[#292926]"
                >
                  <Plus className="w-4 h-4" />
                  {creatingProduct ? 'Publishing...' : 'Publish to Live Catalogue'}
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!regStoreName.trim() || !regLocation.trim()) return;
                  await onRegisterSeller({
                    name: regStoreName,
                    location: regLocation,
                    country: regCountry,
                    specialty: regSpecialty,
                  });
                  setRegStoreName('');
                  setRegLocation('');
                  setRegSpecialty('');
                }}
                className="p-5 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] space-y-3"
              >
                <h4 className="text-sm font-semibold text-[#141413]">Apply to Sell on KORA</h4>
                <input
                  type="text"
                  required
                  placeholder="Business / Brand Name"
                  value={regStoreName}
                  onChange={(e) => setRegStoreName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="City (e.g. Nakuru)"
                    value={regLocation}
                    onChange={(e) => setRegLocation(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Country"
                    value={regCountry}
                    onChange={(e) => setRegCountry(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Product Specialty"
                  value={regSpecialty}
                  onChange={(e) => setRegSpecialty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium">
                  Submit Seller Application
                </button>
              </form>
            </div>

            {/* Live Stock & Order Fulfillment */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-5 rounded-xl bg-white border border-[#E5E2DC] space-y-3">
                <h3 className="font-display text-2xl text-[#141413]">Inventory & Pricing Manager</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E2DC] text-[#57534E]">
                        <th className="py-2 pr-3 font-medium">Product</th>
                        <th className="py-2 px-2 font-medium">Price (KES)</th>
                        <th className="py-2 px-2 font-medium">Stock</th>
                        <th className="py-2 pl-2 font-medium text-right">Adjust</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E2DC]">
                      {sellerProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 pr-3 font-medium text-[#141413]">{p.name}</td>
                          <td className="py-2.5 px-2 font-mono-num">{p.priceKes.toLocaleString()}</td>
                          <td className="py-2.5 px-2 font-mono-num">{p.stock}</td>
                          <td className="py-2.5 pl-2 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onUpdateProduct(p.id, { stock: p.stock + 5 })}
                              className="px-2 py-1 rounded bg-[#F2F0EB] hover:bg-[#E7E5DF]"
                            >
                              +5 Stock
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateProduct(p.id, {
                                  originalPriceKes: p.originalPriceKes || p.priceKes,
                                  priceKes: Math.round(p.priceKes * 0.9),
                                })
                              }
                              className="px-2 py-1 rounded bg-[#F2F0EB] hover:bg-[#E7E5DF]"
                            >
                              10% Off
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white border border-[#E5E2DC] space-y-3">
                <h3 className="font-display text-2xl text-[#141413]">Order Fulfillment Queue</h3>
                <div className="space-y-2.5">
                  {orders.map((ord) => (
                    <div key={ord.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-b border-[#E5E2DC] text-xs">
                      <div>
                        <span className="font-mono-num font-semibold text-[#141413]">{ord.id}</span> · {ord.customerName} ({ord.address.city})
                      </div>
                      <select
                        aria-label={`Update status for ${ord.id}`}
                        value={ord.status}
                        onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        className="px-2.5 py-1.5 rounded border border-[#E5E2DC] bg-[#FAFAF8] text-xs"
                      >
                        {Object.values(OrderStatus).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. MARKETPLACE ADMIN */}
      {activePortal === 'admin' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Platform GMV</p>
              <p className="font-mono-num text-2xl font-semibold text-[#141413] mt-1">
                {formatPrice(totalGmvKes, currency)}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Platform Commission Earned</p>
              <p className="font-mono-num text-2xl font-semibold text-[#B45309] mt-1">
                {formatPrice(totalCommissionKes, currency)}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Verified Vendors</p>
              <p className="font-mono-num text-2xl font-semibold text-[#141413] mt-1">
                {sellers.filter((s) => s.status === 'Approved').length} / {sellers.length}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-[#E5E2DC]">
              <p className="text-xs text-[#57534E]">Active SKUs</p>
              <p className="font-mono-num text-2xl font-semibold text-[#141413] mt-1">{products.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Seller Approval & Commission Table */}
            <div className="lg:col-span-8 p-5 rounded-xl bg-white border border-[#E5E2DC] space-y-4">
              <h3 className="font-display text-2xl text-[#141413]">Seller Approval & Commission Rates</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E2DC] text-[#57534E]">
                      <th className="py-2 pr-3 font-medium">Seller</th>
                      <th className="py-2 px-2 font-medium">Status</th>
                      <th className="py-2 px-2 font-medium">Fee %</th>
                      <th className="py-2 px-2 font-medium">Revenue</th>
                      <th className="py-2 pl-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E2DC]">
                    {sellers.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[#141413]">{s.name}</p>
                          <p className="text-[11px] text-[#57534E]">{s.location}, {s.country}</p>
                        </td>
                        <td className="py-3 px-2">{s.status}</td>
                        <td className="py-3 px-2 font-mono-num">
                          <input
                            type="number"
                            min={2}
                            max={35}
                            value={s.commissionRate}
                            onChange={(e) =>
                              onUpdateSellerAdmin(s.id, { commissionRate: Number(e.target.value) })
                            }
                            className="w-14 px-2 py-1 rounded border border-[#E5E2DC] font-mono-num"
                          />
                        </td>
                        <td className="py-3 px-2 font-mono-num">{formatPrice(s.totalSalesKes, currency)}</td>
                        <td className="py-3 pl-2 text-right space-x-1.5 whitespace-nowrap">
                          {s.status !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => onUpdateSellerAdmin(s.id, { status: 'Approved', verified: true })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#141413] text-[#FAFAF8]"
                            >
                              <Check className="w-3 h-3" />
                              Approve
                            </button>
                          )}
                          {s.status === 'Approved' && (
                            <button
                              type="button"
                              onClick={() => onUpdateSellerAdmin(s.id, { status: 'Suspended' })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E2DC] text-[#57534E]"
                            >
                              <X className="w-3 h-3" />
                              Suspend
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Platform Policy Config & Product Moderation */}
            <div className="lg:col-span-4 space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onUpdateConfig({
                    vatRatePercent: Number(vatRate),
                    freeShippingThresholdKes: Number(freeShipThreshold),
                    defaultCommissionRate: Number(defaultCommission),
                  });
                }}
                className="p-5 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] space-y-3"
              >
                <h4 className="text-sm font-semibold text-[#141413]">Marketplace Fee & Tax Policy</h4>
                <label className="block text-xs text-[#57534E]">
                  Default Seller Commission (%)
                  <input
                    type="number"
                    value={defaultCommission}
                    onChange={(e) => setDefaultCommission(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] font-mono-num text-[#141413]"
                  />
                </label>
                <label className="block text-xs text-[#57534E]">
                  VAT Rate (%)
                  <input
                    type="number"
                    value={vatRate}
                    onChange={(e) => setVatRate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] font-mono-num text-[#141413]"
                  />
                </label>
                <label className="block text-xs text-[#57534E]">
                  Free Shipping Threshold (KES)
                  <input
                    type="number"
                    value={freeShipThreshold}
                    onChange={(e) => setFreeShipThreshold(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] font-mono-num text-[#141413]"
                  />
                </label>
                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium">
                  Save Marketplace Policy
                </button>
              </form>

              <div className="p-5 rounded-xl bg-white border border-[#E5E2DC] space-y-3">
                <h4 className="text-sm font-semibold text-[#141413]">Product Moderation</h4>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#E5E2DC] text-xs">
                  {products.slice(0, 8).map((p) => (
                    <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="truncate text-[#141413]">{p.name}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => onDeleteProduct(p.id)}
                        className="p-1 text-[#78716C] hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
