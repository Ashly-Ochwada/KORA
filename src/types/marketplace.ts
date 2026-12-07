export enum CurrencyCode {
  KES = 'KES',
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
}

export enum DepartmentId {
  ALL = 'all',
  FASHION = 'fashion',
  ELECTRONICS = 'electronics',
  BEAUTY = 'beauty',
  HOME = 'home',
  SPORTS = 'sports',
  BABY_KIDS = 'baby-kids',
  AUTOMOTIVE = 'automotive',
  BOOKS_OFFICE = 'books-office',
}

export enum OrderStatus {
  CONFIRMED = 'Confirmed',
  PROCESSING = 'Processing',
  DISPATCHED = 'Dispatched',
  OUT_FOR_DELIVERY = 'Out for Delivery',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled',
  RETURN_REQUESTED = 'Return Requested',
}

export enum PaymentMethod {
  MPESA = 'M-Pesa Express',
  CARD = 'Visa / Mastercard',
  BANK_TRANSFER = 'Bank Transfer',
}

export type ThreeDModelType =
  | 'headphones'
  | 'sneaker'
  | 'serum'
  | 'lamp'
  | 'tote'
  | 'laptop'
  | 'watch'
  | 'camera';

export type VisualMotif =
  | 'coat'
  | 'dress'
  | 'suit'
  | 'handbag'
  | 'watch'
  | 'sneaker'
  | 'heels'
  | 'laptop'
  | 'smartphone'
  | 'headphones'
  | 'camera'
  | 'serum'
  | 'makeup'
  | 'perfume'
  | 'lamp'
  | 'chair'
  | 'kettle'
  | 'yoga'
  | 'stroller'
  | 'dashcam'
  | 'book'
  | 'desk';

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface ProductReview {
  id: string;
  author: string;
  location: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  date: string;
  helpfulCount: number;
  photoLabel?: string;
}

export interface ProductQuestion {
  id: string;
  author: string;
  question: string;
  answer: string;
  date: string;
}

export interface SellerProfile {
  id: string;
  name: string;
  location: string;
  country: string;
  verified: boolean;
  status: 'Approved' | 'Pending' | 'Suspended';
  rating: number;
  reviewCount: number;
  commissionRate: number;
  totalSalesKes: number;
  specialty: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  department: DepartmentId;
  subCategory: string;
  priceKes: number;
  originalPriceKes?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  sellerId: string;
  sellerName: string;
  sellerLocation: string;
  origin: 'Kenya' | 'International';
  deliveryEstimate: string;
  imageUrl?: string;
  visualMotif: VisualMotif;
  threeDModel?: ThreeDModelType;
  virtualTryOnMode?: 'makeup' | 'sunglasses' | 'apparel' | 'room';
  shortDescription: string;
  description: string;
  colors: ProductColorOption[];
  sizes?: string[];
  material: string;
  warranty?: string;
  returnPolicy: string;
  specs: Record<string, string>;
  fitNotes?: string;
  ingredientsOrUsage?: string;
  featuredTag?: string;
  isTrending?: boolean;
  isNewArrival?: boolean;
  isLuxury?: boolean;
  reviews: ProductReview[];
  questions: ProductQuestion[];
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedColor: string;
  selectedSize?: string;
}

export interface DeliveryAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  street: string;
  city: string;
  country: string;
  isDefault?: boolean;
}

export interface OrderRecord {
  id: string;
  trackingNumber: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  address: DeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  currency: CurrencyCode;
  subtotalKes: number;
  shippingKes: number;
  taxKes: number;
  discountKes: number;
  totalKes: number;
  promoCode?: string;
  status: OrderStatus;
  estimatedDelivery: string;
  carrier: string;
  items: Array<{
    productId: string;
    name: string;
    brand: string;
    sellerId: string;
    quantity: number;
    unitPriceKes: number;
    selectedColor: string;
    selectedSize?: string;
  }>;
}

export interface WishlistCollection {
  id: string;
  name: string;
  productIds: string[];
}

export interface PromotionCampaign {
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'shipping';
  value: number;
  minSpendKes: number;
  active: boolean;
}

export interface MarketplaceConfig {
  defaultCommissionRate: number;
  vatRatePercent: number;
  freeShippingThresholdKes: number;
  activeCampaign: string;
}
