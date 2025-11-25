"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle } from "lucide-react";

function SuccessContent() {
    const searchParams = useSearchParams();
    const [isCreatingOrder, setIsCreatingOrder] = useState(false);
    const [orderDetails, setOrderDetails] = useState({
        orderId: "",
        paymentId: "",
        paymentIntentId: "",
        stripeAccountId: "",
        amount: "",
        currency: "",
        status: "",
        email: "",
    });

    useEffect(() => {
        // Check if this is a Stripe redirect (has payment_intent param)
        const stripePaymentIntent = searchParams.get("payment_intent");
        const redirectStatus = searchParams.get("redirect_status");

        if (stripePaymentIntent && redirectStatus === "succeeded") {
            // This is a Stripe redirect - retrieve checkout data from sessionStorage
            console.log("🔄 Stripe redirect detected, Payment Intent:", stripePaymentIntent);

            const pendingCheckout = sessionStorage.getItem('pendingCheckout');

            if (pendingCheckout) {
                const checkoutData = JSON.parse(pendingCheckout);
                console.log("📦 Retrieved checkout data from sessionStorage:", checkoutData);

                // Set loading state
                setIsCreatingOrder(true);

                // Create order now that payment succeeded
                fetch("/api/orders/create", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        paymentIntentId: stripePaymentIntent,
                        items: checkoutData.items,
                        customer: checkoutData.customer,
                        total: checkoutData.total,
                        currency: checkoutData.currency,
                        storeId: checkoutData.storeId,
                        metadata: checkoutData.metadata,
                    }),
                })
                .then(res => res.json())
                .then(orderData => {
                    console.log("✅ Order created after Stripe redirect:", orderData);

                    // Check if order creation was successful
                    if (!orderData.success) {
                        throw new Error(orderData.error || "Failed to create order");
                    }

                    // Display order details
                    setOrderDetails({
                        orderId: orderData.id || "unknown",
                        paymentId: stripePaymentIntent,
                        paymentIntentId: checkoutData.paymentIntentId,
                        stripeAccountId: checkoutData.stripeAccountId,
                        amount: checkoutData.total.toString(),
                        currency: checkoutData.currency,
                        status: "completed",
                        email: checkoutData.customer.email,
                    });

                    // Clear sessionStorage after successful order creation
                    sessionStorage.removeItem('pendingCheckout');
                    console.log("🧹 Cleared pending checkout from sessionStorage");

                    setIsCreatingOrder(false);
                })
                .catch(error => {
                    console.error("❌ Error creating order after redirect:", error);
                    // Still show what we can
                    setOrderDetails({
                        orderId: "Error creating order",
                        paymentId: stripePaymentIntent,
                        paymentIntentId: checkoutData.paymentIntentId,
                        stripeAccountId: checkoutData.stripeAccountId,
                        amount: checkoutData.total.toString(),
                        currency: checkoutData.currency,
                        status: "error",
                        email: checkoutData.customer.email,
                    });

                    setIsCreatingOrder(false);
                });
            } else {
                console.warn("⚠️ No pending checkout data found in sessionStorage");
                setOrderDetails({
                    orderId: "Not found",
                    paymentId: stripePaymentIntent,
                    paymentIntentId: stripePaymentIntent,
                    stripeAccountId: "Not found",
                    amount: "Unknown",
                    currency: "usd",
                    status: redirectStatus || "succeeded",
                    email: "Not found",
                });
            }
        } else {
            // This is our custom redirect with full params
            setOrderDetails({
                orderId: searchParams.get("orderId") || "",
                paymentId: searchParams.get("paymentId") || "",
                paymentIntentId: searchParams.get("paymentIntentId") || "",
                stripeAccountId: searchParams.get("stripeAccountId") || "",
                amount: searchParams.get("amount") || "",
                currency: searchParams.get("currency") || "usd",
                status: searchParams.get("status") || "",
                email: searchParams.get("email") || "",
            });

            // Clear sessionStorage if there's any pending checkout
            sessionStorage.removeItem('pendingCheckout');
        }
    }, [searchParams]);

    return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
            <div className="max-w-md w-full bg-gray-900 rounded-lg border border-gray-800 shadow-xl p-8 text-center">
                <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center">
                        <CheckCircle className="w-10 h-10 text-green-500" />
                    </div>
                </div>

                <h1 className="text-2xl font-bold text-white mb-3">
                    Payment Successful!
                </h1>
                <p className="text-gray-400 mb-6">
                    Thank you for your purchase. Your order has been confirmed.
                </p>

                <div className="bg-gray-800/50 rounded-lg p-6 mb-6 text-left border border-gray-700">
                    <h2 className="font-semibold text-white mb-4 text-lg">
                        Order Details
                    </h2>
                    {isCreatingOrder ? (
                        <div className="flex items-center justify-center py-4">
                            <div className="w-6 h-6 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mr-2" />
                            <span className="text-gray-400">Creating your order...</span>
                        </div>
                    ) : (
                        <div className="space-y-3 text-sm">
                            {orderDetails.orderId && (
                                <div className="flex justify-between items-start">
                                    <span className="text-gray-400 min-w-[120px]">Order ID:</span>
                                    <span className="text-white font-mono text-xs break-all text-right">
                                        {orderDetails.orderId}
                                    </span>
                                </div>
                            )}
                            {orderDetails.paymentId && (
                                <div className="flex justify-between items-start">
                                    <span className="text-gray-400 min-w-[120px]">Payment ID:</span>
                                    <span className="text-white font-mono text-xs break-all text-right">
                                        {orderDetails.paymentId.substring(0, 20)}...
                                    </span>
                                </div>
                            )}
                            {orderDetails.paymentIntentId && (
                                <div className="flex justify-between items-start">
                                    <span className="text-gray-400 min-w-[120px]">Payment Intent:</span>
                                    <span className="text-white font-mono text-xs break-all text-right">
                                        {orderDetails.paymentIntentId}
                                    </span>
                                </div>
                            )}
                            {orderDetails.stripeAccountId && (
                                <div className="flex justify-between items-start">
                                    <span className="text-gray-400 min-w-[120px]">Stripe Account:</span>
                                    <span className="text-green-400 font-mono text-xs break-all text-right">
                                        {orderDetails.stripeAccountId}
                                    </span>
                                </div>
                            )}
                            {orderDetails.amount && (
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-400">Amount:</span>
                                    <span className="text-white font-semibold">
                                        ${parseFloat(orderDetails.amount).toFixed(2)} {orderDetails.currency.toUpperCase()}
                                    </span>
                                </div>
                            )}
                            {orderDetails.email && (
                                <div className="flex justify-between items-start">
                                    <span className="text-gray-400 min-w-[120px]">Email:</span>
                                    <span className="text-white break-all text-right">
                                        {orderDetails.email}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <a
                    href="https://shopquantum.ai/orders/fulfill"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200"
                >
                    View Order Fulfill
                </a>
            </div>
        </div>
    );
}

export default function SuccessPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="text-white">Loading...</div>
            </div>
        }>
            <SuccessContent />
        </Suspense>
    );
}
