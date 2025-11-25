"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { decodeCheckoutData } from "@/utils/checkout-data";
import { ProductProvider } from "@/contexts/ProductContext";
import CheckoutPage from "./checkout-page";

function CheckoutContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    useEffect(() => {
        const encodedData = searchParams.get("data");

        // Validate data parameter
        if (!encodedData) {
            console.error("❌ Missing data parameter");
            router.push("/not-found");
            return;
        }

        // Try to decode the data
        const decoded = decodeCheckoutData(encodedData);

        if (!decoded) {
            console.error("❌ Invalid data parameter");
            router.push("/not-found");
            return;
        }

        // If validation passed, data is valid
        console.log("✅ Checkout data is valid");
    }, [searchParams, router]);

    const encodedData = searchParams.get("data");

    if (!encodedData) {
        return null;
    }

    return <CheckoutPage />;
}

export default function Home() {
    return (
        <ProductProvider>
            <Suspense fallback={
                <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                    <div className="text-white">Loading...</div>
                </div>
            }>
                <CheckoutContent />
            </Suspense>
        </ProductProvider>
    );
}
