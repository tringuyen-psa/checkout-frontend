"use client";

import { useEffect, Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ProductProvider, type Product } from "@/contexts/ProductContext";
import CheckoutPage from "../checkout-page";

function PayContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [checkoutData, setCheckoutData] = useState<{
        products: Product[];
        storeId: string;
        merchantId?: string;
        redirectUrl?: string;
        metadata?: Record<string, any>;
    } | null>(null);

    useEffect(() => {
        try {
            // Get basic parameters
            const storeParam = searchParams.get("store");
            const redirectUrlParam = searchParams.get("redirectUrl");
            const merchantIdParam = searchParams.get("merchantId");

            // Validate required parameters
            if (!storeParam) {
                console.error("❌ Missing required 'store' parameter");
                router.push("/not-found");
                return;
            }

            if (!merchantIdParam) {
                console.error("❌ Missing required 'merchantId' parameter");
                router.push("/not-found");
                return;
            }

            // Parse products
            const parsedProducts: Product[] = [];

            // Try parsing single product format
            const singleProductId = searchParams.get("product.id");
            const singleProductName = searchParams.get("product.name");
            const singleProductPrice = searchParams.get("product.price");
            const singleProductQuantity = searchParams.get("product.quantity");
            const singleProductImage = searchParams.get("product.image");

            if (singleProductId && singleProductName && singleProductPrice) {
                parsedProducts.push({
                    id: singleProductId,
                    name: singleProductName,
                    price: parseFloat(singleProductPrice),
                    quantity: singleProductQuantity ? parseInt(singleProductQuantity) : 1,
                    image: singleProductImage || undefined,
                });
            }

            // Try parsing multiple products format
            let productIndex = 0;
            while (true) {
                const productId = searchParams.get(`products[${productIndex}].id`);
                const productName = searchParams.get(`products[${productIndex}].name`);
                const productPrice = searchParams.get(`products[${productIndex}].price`);
                const productQuantity = searchParams.get(`products[${productIndex}].quantity`);
                const productImage = searchParams.get(`products[${productIndex}].image`);

                if (!productId || !productName || !productPrice) {
                    break;
                }

                parsedProducts.push({
                    id: productId,
                    name: productName,
                    price: parseFloat(productPrice),
                    quantity: productQuantity ? parseInt(productQuantity) : 1,
                    image: productImage || undefined,
                });

                productIndex++;
            }

            // Also try parsing JSON format
            const productsJsonParam = searchParams.get("products");
            if (productsJsonParam && parsedProducts.length === 0) {
                try {
                    const productsJson = JSON.parse(decodeURIComponent(productsJsonParam));
                    if (Array.isArray(productsJson)) {
                        productsJson.forEach((p: any) => {
                            if (p.id && p.name && p.price) {
                                parsedProducts.push({
                                    id: p.id,
                                    name: p.name,
                                    price: parseFloat(p.price),
                                    quantity: p.quantity ? parseInt(p.quantity) : 1,
                                    image: p.image || undefined,
                                });
                            }
                        });
                    }
                } catch (e) {
                    console.error("❌ Failed to parse products JSON:", e);
                }
            }

            if (parsedProducts.length === 0) {
                console.error("❌ No valid products found in query parameters");
                router.push("/not-found");
                return;
            }

            // Parse metadata
            let parsedMetadata: Record<string, any> = {};
            const metadataParam = searchParams.get("metadata");
            if (metadataParam) {
                try {
                    parsedMetadata = JSON.parse(decodeURIComponent(metadataParam));
                } catch (e) {
                    console.error("❌ Failed to parse metadata:", e);
                }
            }

            // Add merchantId to metadata
            if (merchantIdParam) {
                parsedMetadata.merchantId = merchantIdParam;
            }

            // Set redirect URL: use param if provided, otherwise use default
            const finalRedirectUrl = redirectUrlParam || undefined;

            console.log("✅ Parsed checkout data from query params:", {
                products: parsedProducts,
                storeId: storeParam,
                merchantId: merchantIdParam,
                redirectUrl: finalRedirectUrl,
                metadata: parsedMetadata,
                total: parsedProducts.reduce((sum, p) => sum + p.price * p.quantity, 0),
            });

            setCheckoutData({
                products: parsedProducts,
                storeId: storeParam,
                merchantId: merchantIdParam,
                redirectUrl: finalRedirectUrl,
                metadata: parsedMetadata,
            });

        } catch (error) {
            console.error("❌ Error parsing query parameters:", error);
            router.push("/not-found");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    if (!checkoutData) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="text-white">Loading checkout...</div>
            </div>
        );
    }

    return (
        <CheckoutPage
            initialProducts={checkoutData.products}
            initialStoreId={checkoutData.storeId}
            initialRedirectUrl={checkoutData.redirectUrl}
            initialMetadata={checkoutData.metadata}
        />
    );
}

export default function PayPage() {
    return (
        <ProductProvider>
            <Suspense fallback={
                <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                    <div className="text-white">Loading...</div>
                </div>
            }>
                <PayContent />
            </Suspense>
        </ProductProvider>
    );
}
