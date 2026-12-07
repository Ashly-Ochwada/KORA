import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  INITIAL_CONFIG,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOTIONS,
  INITIAL_SELLERS,
} from './src/data/catalog';
import {
  CurrencyCode,
  DepartmentId,
  MarketplaceConfig,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  PromotionCampaign,
  SellerProfile,
} from './src/types/marketplace';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '12mb' }));

// In-memory live marketplace store (seeded with initial catalog, sellers, orders, promos)
let products: Product[] = structuredClone(INITIAL_PRODUCTS);
let sellers: SellerProfile[] = structuredClone(INITIAL_SELLERS);
let orders: OrderRecord[] = structuredClone(INITIAL_ORDERS);
let promotions: PromotionCampaign[] = structuredClone(INITIAL_PROMOTIONS);
let config: MarketplaceConfig = structuredClone(INITIAL_CONFIG);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// --- Catalog & Discovery ---
app.get('/api/marketplace/state', (_req, res) => {
  res.json({
    products,
    sellers,
    orders,
    promotions,
    config,
  });
});

app.post('/api/products', (req, res) => {
  const body = req.body as Partial<Product>;
  if (!body.name || !body.priceKes || !body.sellerId || !body.department) {
    return res.status(400).json({ error: 'Missing required product fields (name, priceKes, sellerId, department).' });
  }
  const seller = sellers.find((s) => s.id === body.sellerId);
  if (!seller) {
    return res.status(404).json({ error: 'Seller not found.' });
  }
  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    sku: `KORA-${String(products.length + 1).padStart(3, '0')}`,
    name: body.name.trim(),
    brand: body.brand?.trim() || seller.name,
    department: body.department as DepartmentId,
    subCategory: body.subCategory?.trim() || 'Featured Selection',
    priceKes: Math.max(100, Number(body.priceKes)),
    originalPriceKes: body.originalPriceKes ? Number(body.originalPriceKes) : undefined,
    stock: Math.max(0, Number(body.stock ?? 10)),
    rating: 5.0,
    reviewCount: 0,
    sellerId: seller.id,
    sellerName: seller.name,
    sellerLocation: seller.location,
    origin: seller.country === 'Kenya' ? 'Kenya' : 'International',
    deliveryEstimate: seller.country === 'Kenya' ? 'Same-day Nairobi · 2-3 days Regional' : '4-6 days International Express',
    visualMotif: body.visualMotif || 'handbag',
    shortDescription: body.shortDescription?.trim() || 'Curated multi-vendor release.',
    description: body.description?.trim() || body.shortDescription?.trim() || 'Crafted for modern global shoppers.',
    colors: body.colors && body.colors.length > 0 ? body.colors : [{ name: 'Obsidian', hex: '#141413' }],
    sizes: body.sizes,
    material: body.material?.trim() || 'Premium Grade',
    returnPolicy: '30-day buyer protection returns',
    specs: body.specs || { Edition: '2026 Release', Verification: 'Kora Verified Seller' },
    featuredTag: 'Seller Release',
    isNewArrival: true,
    reviews: [],
    questions: [],
  };

  products = [newProduct, ...products];
  res.status(201).json({ product: newProduct });
});

app.patch('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const updates = req.body as Partial<Product>;
  products[idx] = {
    ...products[idx],
    ...(updates.priceKes !== undefined ? { priceKes: Math.max(100, Number(updates.priceKes)) } : {}),
    ...(updates.originalPriceKes !== undefined ? { originalPriceKes: updates.originalPriceKes ? Number(updates.originalPriceKes) : undefined } : {}),
    ...(updates.stock !== undefined ? { stock: Math.max(0, Number(updates.stock)) } : {}),
    ...(updates.featuredTag !== undefined ? { featuredTag: updates.featuredTag } : {}),
  };
  res.json({ product: products[idx] });
});

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  products = products.filter((p) => p.id !== id);
  res.json({ ok: true });
});

// --- Reviews & Q&A ---
app.post('/api/products/:id/reviews', (req, res) => {
  const { id } = req.params;
  const product = products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const { author, location, rating, title, comment } = req.body;
  if (!author || !comment || !rating) {
    return res.status(400).json({ error: 'Author, rating, and comment are required.' });
  }
  const newReview = {
    id: `rev-${Date.now()}`,
    author: String(author).trim(),
    location: String(location || 'Nairobi, KE').trim(),
    rating: Math.min(5, Math.max(1, Number(rating))),
    title: String(title || 'Verified Review').trim(),
    comment: String(comment).trim(),
    verifiedPurchase: true,
    date: new Date().toISOString().slice(0, 10),
    helpfulCount: 0,
  };
  product.reviews = [newReview, ...product.reviews];
  const totalRating = product.reviews.reduce((sum, r) => sum + r.rating, 0);
  product.reviewCount = product.reviews.length;
  product.rating = Number((totalRating / product.reviewCount).toFixed(1));
  res.status(201).json({ product });
});

app.post('/api/products/:id/reviews/:reviewId/helpful', (req, res) => {
  const { id, reviewId } = req.params;
  const product = products.find((p) => p.id === id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const review = product.reviews.find((r) => r.id === reviewId);
  if (!review) return res.status(404).json({ error: 'Review not found.' });
  review.helpfulCount += 1;
  res.json({ product });
});

app.post('/api/products/:id/questions', (req, res) => {
  const { id } = req.params;
  const product = products.find((p) => p.id === id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const { author, question } = req.body;
  if (!question) return res.status(400).json({ error: 'Question is required.' });
  const newQ = {
    id: `qa-${Date.now()}`,
    author: String(author || 'Shopper').trim(),
    question: String(question).trim(),
    answer: `Thank you for asking! ${product.sellerName} verifies this item ships with ${product.returnPolicy.toLowerCase()}.`,
    date: new Date().toISOString().slice(0, 10),
  };
  product.questions = [newQ, ...product.questions];
  res.status(201).json({ product });
});

// --- Orders & Checkout (M-Pesa, Visa/Mastercard, Bank Transfer) ---
app.post('/api/orders', (req, res) => {
  const {
    customerName,
    customerEmail,
    address,
    paymentMethod,
    mpesaPhone,
    cardLast4,
    currency,
    promoCode,
    items,
  } = req.body as {
    customerName: string;
    customerEmail: string;
    address: OrderRecord['address'];
    paymentMethod: PaymentMethod;
    mpesaPhone?: string;
    cardLast4?: string;
    currency: CurrencyCode;
    promoCode?: string;
    items: Array<{ productId: string; quantity: number; selectedColor: string; selectedSize?: string }>;
  };

  if (!customerName || !customerEmail || !address || !items || items.length === 0) {
    return res.status(400).json({ error: 'Incomplete checkout details or empty cart.' });
  }

  // Validate stock & calculate authoritative server-side totals
  let subtotalKes = 0;
  const orderItems: OrderRecord['items'] = [];

  for (const cartItem of items) {
    const product = products.find((p) => p.id === cartItem.productId);
    if (!product) {
      return res.status(404).json({ error: `Product ${cartItem.productId} no longer exists.` });
    }
    const qty = Math.max(1, Math.floor(cartItem.quantity));
    if (product.stock < qty) {
      return res.status(409).json({ error: `Insufficient stock for ${product.name} (${product.stock} left).` });
    }
    subtotalKes += product.priceKes * qty;
    orderItems.push({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      sellerId: product.sellerId,
      quantity: qty,
      unitPriceKes: product.priceKes,
      selectedColor: cartItem.selectedColor || product.colors[0]?.name || 'Standard',
      selectedSize: cartItem.selectedSize,
    });
  }

  // Decrement inventory atomically & attribute seller revenue
  for (const line of orderItems) {
    const product = products.find((p) => p.id === line.productId)!;
    product.stock -= line.quantity;
    const seller = sellers.find((s) => s.id === product.sellerId);
    if (seller) {
      seller.totalSalesKes += line.unitPriceKes * line.quantity;
    }
  }

  let shippingKes =
    subtotalKes >= config.freeShippingThresholdKes
      ? 0
      : address.country.toLowerCase() === 'kenya'
      ? 450
      : 3200;

  let discountKes = 0;
  const normalizedCode = promoCode?.trim().toUpperCase();
  const matchedPromo = normalizedCode
    ? promotions.find((p) => p.code === normalizedCode && p.active && subtotalKes >= p.minSpendKes)
    : undefined;

  if (matchedPromo) {
    if (matchedPromo.discountType === 'percent') {
      discountKes = Math.round((subtotalKes * matchedPromo.value) / 100);
    } else if (matchedPromo.discountType === 'shipping') {
      shippingKes = 0;
    }
  }

  const taxableAmount = Math.max(0, subtotalKes - discountKes);
  const taxKes = Math.round((taxableAmount * config.vatRatePercent) / (100 + config.vatRatePercent));
  const totalKes = taxableAmount + shippingKes;

  const paymentReference =
    paymentMethod === PaymentMethod.MPESA
      ? `MPESA-${Math.random().toString(36).substring(2, 8).toUpperCase()}${mpesaPhone ? ` (${mpesaPhone.slice(-4)})` : ''}`
      : paymentMethod === PaymentMethod.CARD
      ? `CARD-AUTH-${cardLast4 || '4242'}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
      : `EFT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  const newOrder: OrderRecord = {
    id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
    trackingNumber: `KORA-${address.country.toLowerCase() === 'kenya' ? 'KE' : 'INT'}-${Math.floor(100000 + Math.random() * 899999)}`,
    createdAt: new Date().toISOString(),
    customerName,
    customerEmail,
    address,
    paymentMethod,
    paymentReference,
    currency: currency || CurrencyCode.KES,
    subtotalKes,
    shippingKes,
    taxKes,
    discountKes,
    totalKes,
    promoCode: matchedPromo?.code,
    status: OrderStatus.CONFIRMED,
    estimatedDelivery: address.city.toLowerCase() === 'nairobi' ? 'Today by 7:00 PM' : '3-5 Business Days',
    carrier: address.country.toLowerCase() === 'kenya' ? 'Kora Express Kenya' : 'DHL Global Express',
    items: orderItems,
  };

  orders = [newOrder, ...orders];
  res.status(201).json({ order: newOrder, products, sellers });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body as { status: OrderStatus };
  const order = orders.find((o) => o.id === id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  order.status = status;
  res.json({ order });
});

// --- Seller & Marketplace Admin Endpoints ---
app.post('/api/sellers', (req, res) => {
  const { name, location, country, specialty } = req.body;
  if (!name || !location) return res.status(400).json({ error: 'Store name and location are required.' });
  const newSeller: SellerProfile = {
    id: `seller-${Date.now()}`,
    name: String(name).trim(),
    location: String(location).trim(),
    country: String(country || 'Kenya').trim(),
    verified: false,
    status: 'Pending',
    rating: 5.0,
    reviewCount: 0,
    commissionRate: config.defaultCommissionRate,
    totalSalesKes: 0,
    specialty: String(specialty || 'Independent Marketplace Storefront').trim(),
  };
  sellers = [newSeller, ...sellers];
  res.status(201).json({ seller: newSeller });
});

app.patch('/api/admin/sellers/:id', (req, res) => {
  const { id } = req.params;
  const seller = sellers.find((s) => s.id === id);
  if (!seller) return res.status(404).json({ error: 'Seller not found.' });
  const { status, verified, commissionRate } = req.body as Partial<SellerProfile>;
  if (status) seller.status = status;
  if (typeof verified === 'boolean') seller.verified = verified;
  if (typeof commissionRate === 'number') seller.commissionRate = Math.min(35, Math.max(2, commissionRate));
  res.json({ seller });
});

app.patch('/api/admin/config', (req, res) => {
  const updates = req.body as Partial<MarketplaceConfig>;
  config = { ...config, ...updates };
  res.json({ config });
});

// --- Gemini AI Shopping Assistant (Grounded in Live Catalog) ---
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const { query, history, currency } = req.body as {
      query: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      currency?: CurrencyCode;
    };

    if (!query || !query.trim()) {
      return res.status(400).json({ error: 'Please enter a shopping question.' });
    }

    const ai = getGeminiClient();

    const catalogSnapshot = products.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      department: p.department,
      subCategory: p.subCategory,
      priceKes: p.priceKes,
      stock: p.stock,
      rating: p.rating,
      origin: p.origin,
      seller: p.sellerName,
      shortDescription: p.shortDescription,
      specs: p.specs,
      ingredientsOrUsage: p.ingredientsOrUsage,
    }));

    const conversationContext = (history || [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Customer' : 'Concierge'}: ${m.text}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `${conversationContext ? `Recent conversation:\n${conversationContext}\n\n` : ''}Customer request: "${query}"\nPreferred display currency: ${currency || 'KES'}`,
      config: {
        systemInstruction: `You are KORA's expert AI Shopping Concierge. You MUST strictly recommend ONLY real products present in the live catalog JSON below—never invent product names, prices, or stock levels.
Always respect budget constraints in KES (or approximate conversion), stock availability (note if stock is low), and specific preferences (e.g., software development, dinner outfits, skincare ingredients).
Keep your answer concise, warm, editorial, and structured (2-4 sentences plus key comparisons if relevant). Return JSON matching the schema with your helpful reply and the exact product IDs from the catalog that best match.

LIVE CATALOG:
${JSON.stringify(catalogSnapshot)}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Helpful, accurate concierge response citing real prices and specs from the catalog.',
            },
            recommendedProductIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 4 exact product IDs from the live catalog.',
            },
            followUpSuggestion: {
              type: Type.STRING,
              description: 'A short optional follow-up question or filter suggestion.',
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const validIds = new Set(products.map((p) => p.id));
    const recommendedIds = Array.isArray(parsed.recommendedProductIds)
      ? parsed.recommendedProductIds.filter((id: string) => validIds.has(id)).slice(0, 4)
      : [];

    res.json({
      reply: parsed.reply || 'Here are the closest matches currently in stock across KORA.',
      recommendedProductIds: recommendedIds,
      followUpSuggestion: parsed.followUpSuggestion,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach AI shopping assistant.';
    console.error('AI Assistant error:', message);
    res.status(500).json({ error: message });
  }
});

// --- Gemini AI Visual Search ---
app.post('/api/ai/visual-search', async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body as { imageBase64: string; mimeType: string };
    if (!imageBase64 || !mimeType) {
      return res.status(400).json({ error: 'Image data and mimeType are required.' });
    }

    const ai = getGeminiClient();
    const catalogSnapshot = products.map((p) => ({
      id: p.id,
      name: p.name,
      department: p.department,
      subCategory: p.subCategory,
      shortDescription: p.shortDescription,
      colors: p.colors.map((c) => c.name),
      material: p.material,
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          {
            text: `Identify the product style, category, color, and material in this image, and match it to the closest available items in this catalog:\n${JSON.stringify(catalogSnapshot)}`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedStyle: { type: Type.STRING },
            matchedProductIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const validIds = new Set(products.map((p) => p.id));
    const matchedIds = Array.isArray(parsed.matchedProductIds)
      ? parsed.matchedProductIds.filter((id: string) => validIds.has(id)).slice(0, 4)
      : [];

    res.json({
      detectedStyle: parsed.detectedStyle || 'Curated visual match',
      matchedProductIds: matchedIds,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Visual search failed.';
    console.error('Visual Search error:', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KORA Marketplace server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
