# Checkout Frontend - Standalone Checkout Application

This is a standalone Next.js 15 application dedicated to handling the checkout process for the EcomQuant platform. It provides a secure, isolated environment for payment processing using Stripe Connect.

## Overview

The checkout-frontend is a separate Next.js application that:
- Handles all payment processing independently
- Integrates with Stripe Connect for marketplace payments
- Supports multiple payment methods (Cards, Apple Pay, Google Pay, Link)
- Provides admin fallback functionality for stores without payment setup
- Manages order creation after successful payment

## Routes

### 1. `/checkout` Route (Encoded Data)

The traditional checkout route that accepts encoded data via query parameter.

**URL Format:**
```
/checkout?data=<encoded_checkout_data>
```

**Encoding:**
- Uses LZ-String compression to encode checkout data
- Data includes: products, storeId, redirectUrl, metadata

**Example Usage:**
```typescript
import { encodeCheckoutData } from "@/utils/checkout-data";

const checkoutData = {
    products: [
        {
            id: "prod_123",
            name: "Test Product",
            price: 29.99,
            quantity: 2,
            image: "https://example.com/image.jpg"
        }
    ],
    storeId: "store_abc",
    redirectUrl: "/custom-success",
    metadata: {
        merchantId: "merchant_xyz",
        customField: "value"
    }
};

const encoded = encodeCheckoutData(checkoutData);
const url = `/checkout?data=${encoded}`;
```

**Features:**
- Compact URLs (data is compressed)
- All checkout data in single parameter
- Maintains backward compatibility

---

### 2. `/pay` Route (Query Parameters) ⭐ NEW

A more readable checkout route that accepts data via query parameters instead of encoded strings.

**URL Format:**
```
/pay?store=<storeId>&merchantId=<merchantId>&product.id=<id>&product.name=<name>&product.price=<price>
```

**Required Parameters:**
- `store` - Store ID (required)
- `merchantId` - Merchant ID (required)
- Product information (required):
  - `product.id` - Product ID
  - `product.name` - Product name
  - `product.price` - Product price

**Optional Parameters:**
- `product.quantity` - Product quantity (defaults to 1)
- `product.image` - Product image URL
- `redirectUrl` - Custom success page URL
- `metadata.*` - Additional metadata fields

**Supported Product Formats:**

1. **Single Product:**
```
/pay?store=store_abc&merchantId=merchant_xyz&product.id=1&product.name=Laptop&product.price=999.99&product.quantity=2&product.image=https://example.com/laptop.jpg
```

2. **Multiple Products (Array Notation):**
```
/pay?store=store_abc&merchantId=merchant_xyz&products[0].id=1&products[0].name=Laptop&products[0].price=999.99&products[1].id=2&products[1].name=Mouse&products[1].price=29.99
```

3. **Multiple Products (JSON Format):**
```
/pay?store=store_abc&merchantId=merchant_xyz&products=[{"id":"1","name":"Laptop","price":999.99,"quantity":1},{"id":"2","name":"Mouse","price":29.99,"quantity":2}]
```

**Example Usage:**
```typescript
// Generate /pay URL
const payUrl = `/pay?${new URLSearchParams({
    store: "store_abc",
    merchantId: "merchant_xyz",
    "product.id": "prod_123",
    "product.name": "Test Product",
    "product.price": "29.99",
    "product.quantity": "2",
    "product.image": "https://example.com/image.jpg",
    redirectUrl: "/custom-success",
    "metadata.orderId": "order_456"
}).toString()}`;
```

**Benefits:**
- Human-readable URLs
- Easy to construct from frontend
- No encoding/decoding required
- Better for debugging and testing
- SEO-friendly (if needed)

---

## Admin Fallback Functionality

The checkout system includes automatic fallback to the platform admin account when a store doesn't have payment setup or their account isn't active.

### How It Works

1. **Backend Detection:**
   - When fetching payment account via `getPaymentByStoreId()`
   - If no payment record exists, returns admin account
   - If payment record exists but status is not "active", returns admin account
   - Admin fallback records have ID prefix: `admin_fallback_<storeId>`

2. **Frontend Detection:**
   - Checks if `paymentRecord.id` starts with `admin_fallback_`
   - Displays warning notification to user
   - Payment still proceeds normally using platform account

3. **User Notification:**
   - **Success** (green): "Payment account connected successfully" - Store has active account
   - **Warning** (yellow): "Store payment setup pending. Using platform account for checkout." - Using admin fallback
   - **Error** (red): Failed to fetch payment account

### Environment Variable

```bash
ACCOUNT_ADMIN_STRIPE="acct_1SE01SGvqAVA71Vq"
```

This is the platform's Stripe Connect account ID used for fallback payments.

### Benefits

- Seamless checkout experience even for new stores
- No payment failures due to missing setup
- Clear communication to users about payment processing
- Merchants can still accept payments while setting up their account

---

## Payment Flow

### Express Checkout Flow (Apple Pay / Google Pay / Link)

1. User clicks Express Checkout button
2. Browser/wallet handles authentication
3. `handleExpressCheckout()` triggered
4. Create Payment Intent with Stripe account ID
5. Confirm payment with Stripe Elements
6. Create order in backend
7. Redirect to success page with order details

### Regular Checkout Flow

1. User fills in contact and delivery information
2. User enters payment details (card)
3. User clicks "Pay $X.XX USD" button
4. `handlePlaceOrder()` triggered
5. Validate all required fields
6. Create Payment Intent with Stripe account ID
7. Submit payment elements
8. Confirm payment (may trigger 3D Secure)
9. If 3D Secure required:
   - Save checkout data to sessionStorage
   - Redirect to Stripe authentication page
   - User completes authentication
   - Stripe redirects back to `/success`
   - Success page creates order using stored data
10. If no 3D Secure:
    - Create order immediately
    - Redirect to success page

---

## Key Components

### CheckoutPage Component

Main component that handles the entire checkout flow.

**Props:**
```typescript
interface CheckoutPageProps {
    initialProducts?: Product[];      // Pre-loaded products
    initialStoreId?: string;          // Store ID
    initialRedirectUrl?: string;      // Custom success page URL
    initialMetadata?: Record<string, any>; // Additional metadata
}
```

**Features:**
- Product context management
- Stripe account fetching with admin fallback
- Payment intent creation
- Order creation
- Error handling
- Loading states
- Notifications

### CheckoutForm Component

Handles the form and payment processing.

**Features:**
- Contact information form
- Delivery address form
- Payment method selection (Stripe Elements)
- Express checkout options
- Form validation
- Payment processing
- Error display

### StripeWrapper Component

Wraps the checkout with Stripe Elements Provider.

**Props:**
- `amount`: Total amount in dollars
- `currency`: Currency code (default: "usd")

### ProductContext

Global state management for cart/products.

**Methods:**
- `addProduct(product)` - Add product to cart
- `removeProduct(id)` - Remove product
- `updateQuantity(id, quantity)` - Update quantity
- `clearProducts()` - Clear all products
- `setProducts(products)` - Set entire product list
- `getTotal()` - Calculate total amount

---

## API Endpoints Used

### 1. Get Payment Account
```
GET /api/v1/shopquantum-payments-direct/store/:storeId
```

Returns payment record and Stripe account details. Includes admin fallback logic.

**Response:**
```json
{
    "success": true,
    "data": {
        "paymentRecord": {
            "id": "pay_..." | "admin_fallback_<storeId>",
            "store_id": "store_abc",
            "account_stripe_id": "acct_...",
            "status": "active" | "pending"
        },
        "stripeAccount": {
            "id": "acct_...",
            "charges_enabled": true,
            "payouts_enabled": true
        }
    }
}
```

### 2. Create Payment Intent
```
POST /api/stripe/create-payment-intent
```

Creates a Stripe Payment Intent for the checkout.

**Request:**
```json
{
    "amount": 2999,
    "currency": "usd",
    "customerEmail": "customer@example.com",
    "stripeAccountId": "acct_...",
    "metadata": {
        "storeId": "store_abc",
        "sessionId": "session_...",
        "merchantId": "merchant_xyz"
    }
}
```

**Response:**
```json
{
    "success": true,
    "clientSecret": "pi_..._secret_...",
    "paymentIntentId": "pi_..."
}
```

### 3. Create Order
```
POST /api/orders/create
```

Creates an order after successful payment.

**Request:**
```json
{
    "paymentIntentId": "pi_...",
    "items": [
        {
            "id": "prod_123",
            "name": "Product",
            "price": 29.99,
            "quantity": 2
        }
    ],
    "customer": {
        "email": "customer@example.com",
        "firstName": "John",
        "lastName": "Doe",
        "phone": "+1234567890",
        "address": "123 Main St",
        "city": "New York",
        "state": "NY",
        "country": "US",
        "postalCode": "10001"
    },
    "total": 59.98,
    "currency": "usd",
    "storeId": "store_abc",
    "metadata": {
        "stripeAccountId": "acct_..."
    }
}
```

**Response:**
```json
{
    "success": true,
    "id": "order_...",
    "message": "Order created successfully"
}
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
# or
yarn install
```

### 2. Configure Environment Variables

**IMPORTANT**: Update `.env.local` with your actual Stripe key:

```bash
# .env.local already exists, just update the values:

# 1. Get your Stripe publishable key from https://dashboard.stripe.com/apikeys
# 2. Replace pk_test_your_key_here with your actual key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51ABC...xyz

# 3. Set your backend API URL
NEXT_PUBLIC_API_URL=http://localhost:3000

# 4. Set checkout URL (used as default redirectUrl)
NEXT_PUBLIC_CHECKOUT_URL=http://localhost:3001
```

**⚠️ Without a valid Stripe key, you'll see a configuration error page.**

### 3. Run Development Server

```bash
npm run dev
# or
yarn dev
```

The application will be available at [http://localhost:3001](http://localhost:3001)

### 4. Build for Production

```bash
npm run build
npm run start
```

---

## Project Structure

```
checkout-frontend/
├── app/
│   ├── checkout-page.tsx      # Main checkout form component
│   ├── page.tsx                # Home page with /checkout validation
│   ├── pay/
│   │   └── page.tsx            # /pay route with query parameters
│   ├── success/                # Success page after payment
│   ├── not-found.tsx           # 404 page
│   ├── layout.tsx              # Root layout
│   └── globals.css             # Global styles
├── components/
│   ├── ui/                     # Reusable UI components
│   ├── order-summary.tsx       # Order summary component
│   ├── payment-methods.tsx     # Payment form component
│   └── stripe-wrapper.tsx      # Stripe Elements wrapper
├── contexts/
│   └── ProductContext.tsx      # Product state management
├── services/
│   └── shopquantum-payment-direct.service.ts  # API service
├── utils/
│   └── checkout-data.ts        # Encoding/decoding utilities
└── lib/
    └── utils.ts                # Utility functions
```

---

## Testing

### Test /checkout Route
```bash
# Generate encoded URL and test
curl "http://localhost:3001/checkout?data=<encoded_data>"
```

### Test /pay Route

**Single Product:**
```bash
curl "http://localhost:3001/pay?store=store_abc&merchantId=merchant_xyz&product.id=1&product.name=Test&product.price=29.99"
```

**Multiple Products:**
```bash
curl "http://localhost:3001/pay?store=store_abc&merchantId=merchant_xyz&products[0].id=1&products[0].name=Product1&products[0].price=29.99&products[1].id=2&products[1].name=Product2&products[1].price=39.99"
```

### Test Admin Fallback

1. Use a store ID that doesn't have payment setup
2. Navigate to checkout
3. Should see warning notification: "Store payment setup pending. Using platform account for checkout."
4. Payment should proceed normally using admin account

---

## Deployment

### Vercel (Recommended)

```bash
npm run prod
# or use Vercel CLI
vercel --prod
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

---

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | Yes |
| `NEXT_PUBLIC_API_URL` | Backend API URL | Yes |
| `NEXT_PUBLIC_CHECKOUT_URL` | Checkout frontend URL (default redirectUrl) | Yes |

---

## Security Considerations

1. **Payment Intent Creation**: Always created on server-side, never client-side
2. **Stripe Account Validation**: Backend validates account before processing
3. **Order Creation**: Only after successful payment confirmation
4. **3D Secure**: Supported for enhanced security
5. **HTTPS Required**: All payment processing requires HTTPS in production

---

## Troubleshooting

### Issue: "Store payment account not configured"

**Solution**: This is expected for stores without payment setup. The system should automatically fallback to admin account. If not working:
1. Check `ACCOUNT_ADMIN_STRIPE` environment variable in backend
2. Verify backend `/api/v1/shopquantum-payments-direct/store/:storeId` endpoint
3. Check browser console for fallback detection logs

### Issue: "Payment system not ready"

**Solution**:
1. Verify Stripe publishable key is set in `.env.local`
2. Check Stripe Elements loaded correctly
3. Ensure StripeWrapper is properly wrapping CheckoutForm

### Issue: Order not created after payment

**Solution**:
1. Check sessionStorage for pendingCheckout data (3D Secure flow)
2. Verify `/api/orders/create` endpoint is accessible
3. Check browser console for API errors
4. Verify payment intent ID is being passed correctly

### Issue: "Invalid data parameter"

**Solution**:
1. For `/checkout` route: Verify data is properly encoded using `encodeCheckoutData()`
2. For `/pay` route: Ensure all required parameters are present (store, merchantId, product info)
3. Check console logs for specific validation errors

### Issue: Redirects to 404 immediately

**Solution**:
- Check the `data` query parameter in the URL (for /checkout)
- Verify required params are present (for /pay)
- Check browser console for detailed error messages

---

## Migration from /checkout to /pay

If you want to migrate from the encoded `/checkout` route to the query parameter `/pay` route:

**Before:**
```typescript
const encoded = encodeCheckoutData(data);
window.location.href = `/checkout?data=${encoded}`;
```

**After:**
```typescript
const params = new URLSearchParams({
    store: data.storeId,
    merchantId: data.metadata.merchantId,
    "product.id": data.products[0].id,
    "product.name": data.products[0].name,
    "product.price": data.products[0].price.toString(),
    "product.quantity": data.products[0].quantity.toString(),
    "product.image": data.products[0].image || "",
    redirectUrl: data.redirectUrl || "",
});
window.location.href = `/pay?${params.toString()}`;
```

---

## Key Differences from Main Frontend

1. **Standalone Application**: Runs independently on port 3001
2. **Enhanced Validation**: Automatic 404 redirect for invalid checkout links
3. **Simplified**: Only includes checkout-related functionality
4. **Optimized Dependencies**: Minimal package.json with only required dependencies
5. **Direct API Calls**: Uses fetch instead of axios for API calls
6. **Admin Fallback**: Automatic fallback to platform account for stores without payment setup
7. **Two Routes**: Both `/checkout` (encoded) and `/pay` (query params) supported

---

## Future Enhancements

- [ ] Support for discount codes
- [ ] Support for shipping options
- [ ] Tax calculation integration
- [ ] Multiple currency support
- [ ] Saved payment methods
- [ ] Guest checkout optimization
- [ ] Order tracking integration
- [ ] Email confirmation customization

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review browser console logs
3. Check backend API logs
4. Contact development team

---

## Related Documentation

- [Stripe Connect Documentation](https://stripe.com/docs/connect)
- [Stripe Elements Documentation](https://stripe.com/docs/stripe-js)
- [Next.js 15 Documentation](https://nextjs.org/docs)
- [Main Frontend Documentation](../frontend/README.md)

---

## License

Proprietary - EcomQuant Platform
