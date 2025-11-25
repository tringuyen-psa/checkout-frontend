# Quick Setup Guide

## 🚀 Thiết Lập Nhanh

### 1. Cấu Hình Stripe Key

**QUAN TRỌNG**: Bạn cần thay thế Stripe key placeholder trong file `.env.local`

#### Lấy Stripe Publishable Key:

1. Đăng nhập vào [Stripe Dashboard](https://dashboard.stripe.com)
2. Vào **Developers** → **API keys**
3. Copy **Publishable key** (bắt đầu với `pk_test_` hoặc `pk_live_`)

#### Cập nhật `.env.local`:

```bash
# Mở file .env.local
nano .env.local

# Thay thế dòng này:
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here

# Bằng key thật của bạn:
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51ABC...xyz
```

### 2. Khởi Động App

```bash
# Cài đặt dependencies (nếu chưa)
npm install

# Chạy dev server
npm run dev
```

App sẽ chạy tại: **http://localhost:3001**

### 3. Kiểm Tra Lỗi

#### Lỗi: "Payment System Configuration Error"
✅ **Nguyên nhân**: Chưa cập nhật Stripe key
✅ **Giải pháp**: Làm theo bước 1 ở trên

#### Lỗi: "Failed to fetch" / "TypeError: Failed to fetch"
✅ **Nguyên nhân**:
- Stripe key không hợp lệ
- Network issue
- CORS issue

✅ **Giải pháp**:
1. Kiểm tra lại Stripe key
2. Kiểm tra network connection
3. Restart dev server: `npm run dev`

#### Lỗi: "Redirects to 404"
✅ **Nguyên nhân**: Data parameter không hợp lệ
✅ **Giải pháp**: Kiểm tra URL có đúng format không:
```
http://localhost:3001?data=ENCODED_STRING
```

### 4. Test Checkout Flow

#### Tạo Test Checkout Link:

Sử dụng code sau để tạo checkout link test:

```typescript
import { generateCheckoutUrl } from '@/utils/checkout-data';

const testCheckoutUrl = generateCheckoutUrl({
  products: [
    {
      id: "test_prod_1",
      name: "Test Product",
      price: 29.99,
      quantity: 1,
      image: "https://via.placeholder.com/150"
    }
  ],
  storeId: "test_store_123",
  metadata: {
    merchantId: "test_merchant_123"
  }
}, "http://localhost:3001");

console.log("Test Checkout URL:", testCheckoutUrl);
```

#### Stripe Test Cards:

Dùng các test card sau để test payment:

| Card Number | Scenario |
|-------------|----------|
| `4242 4242 4242 4242` | Success |
| `4000 0000 0000 9995` | Declined |
| `4000 0027 6000 3184` | 3D Secure |

- **CVV**: Bất kỳ 3 số nào (VD: 123)
- **Expiry**: Bất kỳ ngày tương lai (VD: 12/34)
- **ZIP**: Bất kỳ (VD: 12345)

### 5. Backend API Configuration

Đảm bảo backend API đang chạy và các endpoints sau hoạt động:

```bash
# Kiểm tra backend
curl http://localhost:3000/api/health

# Hoặc thay đổi API URL trong .env.local nếu backend chạy ở port khác
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 📝 Checklist

- [ ] Đã cập nhật Stripe publishable key
- [ ] Backend API đang chạy
- [ ] Dev server khởi động thành công
- [ ] Không có lỗi trong console
- [ ] Test checkout flow hoạt động

## 🆘 Troubleshooting

### App không start
```bash
# Xóa node_modules và reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Port 3001 đã được sử dụng
```bash
# Thay đổi port trong package.json
"dev": "next dev -p 3002"
```

### Vẫn gặp lỗi?
1. Kiểm tra console log
2. Xem file README.md để biết thêm chi tiết
3. Đảm bảo tất cả environment variables được set đúng

## 🎉 Done!

Khi mọi thứ hoạt động:
- ✅ Không có warning/error trong console
- ✅ Checkout form hiển thị đầy đủ
- ✅ Stripe Elements load thành công
- ✅ Test payment hoạt động

Happy coding! 🚀
