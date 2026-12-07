import React, { useState } from 'react';
import { X, Minus, Plus, Trash2, Bookmark, CheckCircle2, Smartphone, CreditCard, Building2 } from 'lucide-react';
import {
  CartItem,
  CurrencyCode,
  DeliveryAddress,
  MarketplaceConfig,
  OrderRecord,
  PaymentMethod,
  Product,
  PromotionCampaign,
} from '../types/marketplace';
import { formatPrice } from '../utils/currency';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  items: CartItem[];
  savedForLater: CartItem[];
  products: Product[];
  currency: CurrencyCode;
  addresses: DeliveryAddress[];
  promotions: PromotionCampaign[];
  config: MarketplaceConfig;
  onClose: () => void;
  onUpdateQty: (productId: string, color: string, size: string | undefined, delta: number) => void;
  onRemoveItem: (productId: string, color: string, size?: string) => void;
  onMoveToSaved: (item: CartItem) => void;
  onMoveSavedToCart: (item: CartItem) => void;
  onCompleteOrder: (payload: {
    customerName: string;
    customerEmail: string;
    address: DeliveryAddress;
    paymentMethod: PaymentMethod;
    mpesaPhone?: string;
    cardLast4?: string;
    currency: CurrencyCode;
    promoCode?: string;
    items: CartItem[];
  }) => Promise<OrderRecord>;
  onTrackOrder: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  items,
  savedForLater,
  products,
  currency,
  addresses,
  promotions,
  config,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onMoveToSaved,
  onMoveSavedToCart,
  onCompleteOrder,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromotionCampaign | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  const [checkoutType, setCheckoutType] = useState<'registered' | 'guest'>('registered');
  const [customerName, setCustomerName] = useState('Ashly Wochwada');
  const [customerEmail, setCustomerEmail] = useState('ashlywochwada@gmail.com');
  const [selectedAddressId, setSelectedAddressId] = useState(addresses[0]?.id || 'custom');
  const [customStreet, setCustomStreet] = useState('14 Riverside Drive, Westlands');
  const [customCity, setCustomCity] = useState('Nairobi');
  const [customCountry, setCustomCountry] = useState('Kenya');
  const [customPhone, setCustomPhone] = useState('+254 712 345 678');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.MPESA);
  const [mpesaPhone, setMpesaPhone] = useState('0712 345 678');
  const [cardHolder, setCardHolder] = useState('Ashly Wochwada');
  const [cardLast4, setCardLast4] = useState('4242');

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const enrichedItems = items
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      return product ? { ...ci, product } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotalKes = enrichedItems.reduce((sum, line) => sum + line.product.priceKes * line.quantity, 0);

  const activeAddress: DeliveryAddress =
    selectedAddressId !== 'custom'
      ? addresses.find((a) => a.id === selectedAddressId) || addresses[0]
      : {
          id: 'addr-guest',
          label: 'Delivery Address',
          recipient: customerName,
          phone: customPhone,
          street: customStreet,
          city: customCity,
          country: customCountry,
        };

  let shippingKes =
    subtotalKes === 0
      ? 0
      : subtotalKes >= config.freeShippingThresholdKes
      ? 0
      : activeAddress?.country.toLowerCase() === 'kenya'
      ? 450
      : 3200;

  let discountKes = 0;
  if (appliedPromo && subtotalKes >= appliedPromo.minSpendKes) {
    if (appliedPromo.discountType === 'percent') {
      discountKes = Math.round((subtotalKes * appliedPromo.value) / 100);
    } else if (appliedPromo.discountType === 'shipping') {
      shippingKes = 0;
    }
  }

  const totalKes = Math.max(0, subtotalKes - discountKes) + shippingKes;
  const taxIncludedKes = Math.round((Math.max(0, subtotalKes - discountKes) * config.vatRatePercent) / (100 + config.vatRatePercent));

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    const found = promotions.find((p) => p.code === code && p.active);
    if (!found) {
      setPromoMessage('Invalid or expired promo code. Try KORA10, NAIROBI20, or FREESHIP.');
      setAppliedPromo(null);
      return;
    }
    if (subtotalKes < found.minSpendKes) {
      setPromoMessage(`Minimum spend of ${formatPrice(found.minSpendKes, currency)} required for ${found.code}.`);
      return;
    }
    setAppliedPromo(found);
    setPromoMessage(`${found.code} applied: ${found.title}`);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enrichedItems.length === 0) return;
    setSubmitting(true);
    setCheckoutError(null);
    try {
      const order = await onCompleteOrder({
        customerName,
        customerEmail,
        address: activeAddress,
        paymentMethod,
        mpesaPhone: paymentMethod === PaymentMethod.MPESA ? mpesaPhone : undefined,
        cardLast4: paymentMethod === PaymentMethod.CARD ? cardLast4 : undefined,
        currency,
        promoCode: appliedPromo?.code,
        items,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag and Checkout"
    >
      <div className="w-full max-w-lg h-full bg-[#FAFAF8] border-l border-[#E5E2DC] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E2DC]">
          <div>
            <h3 className="font-display text-2xl text-[#141413]">
              {step === 'bag' ? 'Shopping Bag' : step === 'checkout' ? 'Secure Checkout' : 'Order Confirmed'}
            </h3>
            <p className="text-xs text-[#57534E]">
              {step === 'bag'
                ? `${enrichedItems.reduce((s, i) => s + i.quantity, 0)} items · Free delivery over ${formatPrice(config.freeShippingThresholdKes, currency)}`
                : step === 'checkout'
                ? 'M-Pesa Express, Visa/Mastercard & Bank Transfer'
                : 'Confirmation & tracking dispatched'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 rounded-lg text-[#57534E] hover:bg-[#F2F0EB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-[#F2F0EB] border border-[#E5E2DC] space-y-3">
                <div className="flex items-center gap-2.5 text-[#141413]">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  <span className="text-sm font-semibold">
                    Order {confirmedOrder.id} Confirmed — Preparing Shipment
                  </span>
                </div>
                <p className="text-xs text-[#44403C]">
                  Payment Reference: <span className="font-mono-num font-medium">{confirmedOrder.paymentReference}</span>
                </p>
                <p className="text-xs text-[#44403C]">
                  Tracking ID: <span className="font-mono-num font-semibold text-[#141413]">{confirmedOrder.trackingNumber}</span> · {confirmedOrder.carrier}
                </p>
                <p className="text-xs text-[#44403C]">
                  Estimated Arrival: <strong>{confirmedOrder.estimatedDelivery}</strong>
                </p>
              </div>

              <div className="space-y-2 border-t border-[#E5E2DC] pt-4 text-xs">
                {confirmedOrder.items.map((line, i) => (
                  <div key={i} className="flex justify-between py-1.5">
                    <span className="text-[#141413]">
                      {line.quantity}× {line.name} ({line.selectedColor})
                    </span>
                    <span className="font-mono-num font-medium">
                      {formatPrice(line.unitPriceKes * line.quantity, currency)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-3 border-t border-[#E5E2DC] text-sm font-semibold text-[#141413]">
                  <span>Total Paid</span>
                  <span className="font-mono-num">{formatPrice(confirmedOrder.totalKes, currency)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTrackOrder();
                  }}
                  className="flex-1 py-3 rounded-lg bg-[#141413] text-[#FAFAF8] text-xs font-medium hover:bg-[#292926]"
                >
                  Track Live Delivery
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-lg border border-[#E5E2DC] bg-white text-xs font-medium text-[#141413]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}

          {step === 'bag' && (
            <>
              {enrichedItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-medium text-[#141413]">Your shopping bag is currently empty.</p>
                  <p className="text-xs text-[#57534E]">
                    Explore Fashion, Electronics, Beauty, or 3D Studio picks to add items.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {enrichedItems.map((line) => (
                    <div
                      key={`${line.productId}-${line.selectedColor}-${line.selectedSize || 'na'}`}
                      className="flex gap-4 pb-4 border-b border-[#E5E2DC]"
                    >
                      <ProductVisual
                        product={line.product}
                        compact
                        className="w-20 h-20 rounded-lg border border-[#E5E2DC] shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[#57534E]">{line.product.brand}</p>
                          <p className="text-sm font-medium text-[#141413] truncate">{line.product.name}</p>
                          <p className="text-xs text-[#57534E]">
                            {line.selectedColor}
                            {line.selectedSize ? ` · Size ${line.selectedSize}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-[#E5E2DC] rounded-md bg-white">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => onUpdateQty(line.productId, line.selectedColor, line.selectedSize, -1)}
                              className="p-1.5 text-[#57534E] hover:text-[#141413]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono-num font-medium">{line.quantity}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => onUpdateQty(line.productId, line.selectedColor, line.selectedSize, 1)}
                              className="p-1.5 text-[#57534E] hover:text-[#141413]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-mono-num text-sm font-semibold text-[#141413]">
                            {formatPrice(line.product.priceKes * line.quantity, currency)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 mt-2 text-[11px] text-[#57534E]">
                          <button
                            type="button"
                            onClick={() => onMoveToSaved(line)}
                            className="inline-flex items-center gap-1 hover:text-[#141413]"
                          >
                            <Bookmark className="w-3 h-3" />
                            Save for later
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(line.productId, line.selectedColor, line.selectedSize)}
                            className="inline-flex items-center gap-1 hover:text-red-700"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Promo Code */}
              {enrichedItems.length > 0 && (
                <form onSubmit={handleApplyPromo} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Promo code (KORA10, NAIROBI20, FREESHIP)"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs uppercase"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-xs font-medium text-[#141413] hover:bg-[#E7E5DF]"
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage && <p className="text-[11px] text-[#B45309]">{promoMessage}</p>}
                </form>
              )}

              {/* Saved for later */}
              {savedForLater.length > 0 && (
                <div className="pt-4 border-t border-[#E5E2DC] space-y-3">
                  <p className="text-xs font-semibold text-[#141413]">Saved for Later ({savedForLater.length})</p>
                  {savedForLater.map((saved) => {
                    const p = products.find((item) => item.id === saved.productId);
                    if (!p) return null;
                    return (
                      <div key={`${saved.productId}-${saved.selectedColor}`} className="flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-[#44403C]">{p.name}</span>
                        <button
                          type="button"
                          onClick={() => onMoveSavedToCart(saved)}
                          className="px-2.5 py-1 rounded bg-[#141413] text-[#FAFAF8] text-[11px] whitespace-nowrap"
                        >
                          Move to Bag
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="kora-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
              {/* Guest vs Registered */}
              <div className="flex gap-2 p-1 rounded-lg bg-[#F2F0EB]">
                <button
                  type="button"
                  onClick={() => setCheckoutType('registered')}
                  className={`flex-1 py-2 rounded-md text-xs font-medium transition-colors ${
                    checkoutType === 'registered' ? 'bg-white text-[#141413] shadow-sm' : 'text-[#57534E]'
                  }`}
                >
                  Registered Account
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutType('guest')}
                  className={`flex-1 py-2 rounded-md text-xs font-medium transition-colors ${
                    checkoutType === 'guest' ? 'bg-white text-[#141413] shadow-sm' : 'text-[#57534E]'
                  }`}
                >
                  Guest Checkout
                </button>
              </div>

              {/* Customer Info */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#141413]">Contact & Delivery</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email for receipt"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  />
                </div>

                {checkoutType === 'registered' && addresses.length > 0 && (
                  <select
                    value={selectedAddressId}
                    onChange={(e) => setSelectedAddressId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                  >
                    {addresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.label}: {addr.street}, {addr.city}, {addr.country}
                      </option>
                    ))}
                    <option value="custom">Use a different delivery address</option>
                  </select>
                )}

                {(checkoutType === 'guest' || selectedAddressId === 'custom') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Street / Building"
                      value={customStreet}
                      onChange={(e) => setCustomStreet(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                    <select
                      value={customCountry}
                      onChange={(e) => setCustomCountry(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    >
                      <option value="Kenya">Kenya</option>
                      <option value="Uganda">Uganda</option>
                      <option value="Tanzania">Tanzania</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="United States">United States</option>
                    </select>
                    <input
                      type="tel"
                      required
                      placeholder="Delivery phone"
                      value={customPhone}
                      onChange={(e) => setCustomPhone(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#141413]">Payment Integration</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: PaymentMethod.MPESA, label: 'M-Pesa', icon: Smartphone },
                    { id: PaymentMethod.CARD, label: 'Visa / MC', icon: CreditCard },
                    { id: PaymentMethod.BANK_TRANSFER, label: 'Bank EFT', icon: Building2 },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border text-xs font-medium transition-colors ${
                          paymentMethod === pm.id
                            ? 'border-[#141413] bg-[#141413] text-[#FAFAF8]'
                            : 'border-[#E5E2DC] bg-white text-[#44403C]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === PaymentMethod.MPESA && (
                  <div className="p-3.5 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] space-y-2">
                    <label className="block text-xs font-medium text-[#141413]">
                      Safaricom M-Pesa Express Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={mpesaPhone}
                      onChange={(e) => setMpesaPhone(e.target.value)}
                      placeholder="07XX XXX XXX"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs font-mono-num"
                    />
                    <p className="text-[11px] text-[#57534E]">
                      An encrypted STK Push prompt will verify {formatPrice(totalKes, CurrencyCode.KES)} directly with Safaricom Daraja.
                    </p>
                  </div>
                )}

                {paymentMethod === PaymentMethod.CARD && (
                  <div className="p-3.5 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] space-y-2.5">
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Cardholder Name"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E5E2DC] text-xs"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#57534E]">Tokenized Visa / Mastercard Reference (Last 4):</span>
                      <input
                        type="text"
                        maxLength={4}
                        value={cardLast4}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                        className="w-20 px-2.5 py-1.5 rounded bg-white border border-[#E5E2DC] text-xs font-mono-num text-center"
                      />
                    </div>
                    <p className="text-[11px] text-[#57534E]">
                      Zero raw card numbers are ever stored on KORA servers; authorization uses PCI-DSS provider tokens.
                    </p>
                  </div>
                )}

                {paymentMethod === PaymentMethod.BANK_TRANSFER && (
                  <div className="p-3.5 rounded-lg bg-[#F2F0EB] border border-[#E5E2DC] text-xs text-[#44403C]">
                    Instant PesaLink / SWIFT escrow settlement verified before seller dispatch.
                  </div>
                )}
              </div>

              {checkoutError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {checkoutError}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer Totals & Action */}
        {step !== 'confirmed' && enrichedItems.length > 0 && (
          <div className="p-6 border-t border-[#E5E2DC] bg-white space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span className="font-mono-num text-[#141413]">{formatPrice(subtotalKes, currency)}</span>
              </div>
              {discountKes > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Discount ({appliedPromo?.code})</span>
                  <span className="font-mono-num">−{formatPrice(discountKes, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#57534E]">
                <span>Delivery ({activeAddress.city})</span>
                <span className="font-mono-num text-[#141413]">
                  {shippingKes === 0 ? 'Complimentary' : formatPrice(shippingKes, currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#78716C]">
                <span>Included VAT ({config.vatRatePercent}%)</span>
                <span className="font-mono-num">{formatPrice(taxIncludedKes, currency)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E2DC] text-sm font-semibold text-[#141413]">
                <span>Total</span>
                <span className="font-mono-num">{formatPrice(totalKes, currency)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-sm font-medium hover:bg-[#292926]"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3.5 rounded-lg border border-[#E5E2DC] text-xs font-medium text-[#141413]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="kora-checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3.5 rounded-lg bg-[#141413] text-[#FAFAF8] text-sm font-medium hover:bg-[#292926] disabled:opacity-50"
                >
                  {submitting
                    ? 'Authorizing Payment...'
                    : `Pay ${formatPrice(totalKes, currency)} via ${paymentMethod === PaymentMethod.MPESA ? 'M-Pesa' : paymentMethod === PaymentMethod.CARD ? 'Card' : 'EFT'}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
