# Quick Start Guide - Checkout Frontend

## 🚀 Start in 3 Steps

### 1️⃣ Update Stripe Key
```bash
# Edit .env.local
nano .env.local

# Replace this line:
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here

# With your real key from: https://dashboard.stripe.com/apikeys
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51ABC...xyz
```

### 2️⃣ Verify Backend is Running
```bash
# Check if backend is running at port 29000
curl http://localhost:29000/shopquantum-payments-direct/store/test

# Should return JSON (not 404)
```

### 3️⃣ Start App
```bash
npm run dev
# or
yarn dev
```

✅ **Done!** Open http://localhost:3001

---

## 🧪 Test with Sample Checkout Link

### Create Test Link (from another app):
```typescript
import { generateCheckoutUrl } from '@/utils/checkout-data';

const testUrl = generateCheckoutUrl({
  products: [
    {
      id: "test_1",
      name: "Test Product",
      price: 29.99,
      quantity: 1,
      image: "https://via.placeholder.com/150"
    }
  ],
  storeId: "8efa4d88-4c26-4f51-acb5-df5e161d3f13", // Your real store ID
  metadata: {
    merchantId: "your_merchant_id" // Required!
  }
}, "http://localhost:3001");

console.log(testUrl);
// Visit this URL in browser
```

---

## 🎴 Stripe Test Cards

| Card Number | Result |
|-------------|--------|
| 4242 4242 4242 4242 | ✅ Success |
| 4000 0000 0000 9995 | ❌ Declined |
| 4000 0027 6000 3184 | 🔐 3D Secure |

- CVV: Any 3 digits (e.g., 123)
- Expiry: Any future date (e.g., 12/34)
- ZIP: Any (e.g., 12345)

---

## 🔍 Troubleshooting

### ❌ "Payment System Configuration Error"
**Fix**: Update Stripe key in `.env.local` (see Step 1)

### ❌ "404 API endpoint not found"
**Cause**: Backend not running or wrong URL
**Fix**:
```bash
# Check backend URL in .env.local
NEXT_PUBLIC_API_URL=http://localhost:29000

# Verify backend is running
curl http://localhost:29000/shopquantum-payments-direct/store/test
```

### ❌ Redirects to 404 immediately
**Cause**: Invalid checkout data
**Fix**:
- Check URL has `?data=...` parameter
- Verify data is properly encoded
- Check console for decode errors

### ❌ "Failed to fetch"
**Fix**: Restart dev server
```bash
# Stop (Ctrl+C) and restart
npm run dev
```

---

## 📂 Important Files

| File | Purpose |
|------|---------|
| `.env.local` | Configuration (Stripe key, API URL) |
| `app/checkout-page.tsx` | Main checkout logic |
| `app/api/*/route.ts` | API proxy routes |
| `utils/checkout-data.ts` | Encoding/decoding |

---

## 🆘 Still Having Issues?

1. Check console for errors
2. Check backend is running: `curl http://localhost:29000`
3. Check Stripe key is valid
4. Read [SETUP.md](./SETUP.md) for detailed guide
5. Read [README.md](./README.md) for full documentation

---

## ✅ Checklist

- [ ] Stripe key updated in `.env.local`
- [ ] Backend running at port 29000
- [ ] Dev server started successfully
- [ ] No errors in console
- [ ] Test checkout link works

**All checked?** You're ready to go! 🎉
