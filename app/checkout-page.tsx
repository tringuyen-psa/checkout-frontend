"use client";

import React from "react";
import { useState, useEffect } from "react";
import { ChevronLeft, Lock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { OrderSummary } from "@/components/order-summary";
import { PaymentMethods } from "@/components/payment-methods";
import { StripeWrapper } from "@/components/stripe-wrapper";
import { useStripe, useElements, ExpressCheckoutElement } from "@stripe/react-stripe-js";
import { useProducts, type Product } from "@/contexts/ProductContext";
import { useSearchParams } from "next/navigation";
import { decodeCheckoutData } from "@/utils/checkout-data";
import type { StripeExpressCheckoutElementConfirmEvent } from "@stripe/stripe-js";
import shopQuantumPaymentDirectService from "@/services/shopquantum-payment-direct.service";

interface CheckoutPageProps {
    initialProducts?: Product[];
    initialStoreId?: string;
    initialRedirectUrl?: string;
    initialMetadata?: Record<string, any>;
}

export default function CheckoutPage({
    initialProducts,
    initialStoreId,
    initialRedirectUrl,
    initialMetadata,
}: CheckoutPageProps = {}) {
    const searchParams = useSearchParams();
    const { setProducts: setContextProducts, products, getTotal } = useProducts();
    const [storeId, setStoreId] = useState<string>(initialStoreId || "");
    const [redirectUrl, setRedirectUrl] = useState<string | undefined>(initialRedirectUrl);
    const [metadata, setMetadata] = useState<Record<string, any> | undefined>(initialMetadata);
    const [stripeAccountId, setStripeAccountId] = useState<string | undefined>();

    // Form states with auto-fill from localStorage
    const [email, setEmail] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [address, setAddress] = useState("");
    const [apartment, setApartment] = useState("");
    const [city, setCity] = useState("");
    const [state, setState] = useState("");
    const [zipCode, setZipCode] = useState("");
    const [phone, setPhone] = useState("");
    const [country, setCountry] = useState("United States");
    const [saveInfo, setSaveInfo] = useState(true);

    // Load saved information on mount
    useEffect(() => {
        if (typeof window !== "undefined") {
            const savedInfo = localStorage.getItem("checkoutInfo");
            console.log("🔍 Checking for saved checkout info...");
            if (savedInfo) {
                try {
                    const parsed = JSON.parse(savedInfo);
                    console.log("✅ Found saved info:", parsed);
                    setEmail(parsed.email || "");
                    setFirstName(parsed.firstName || "");
                    setLastName(parsed.lastName || "");
                    setAddress(parsed.address || "");
                    setApartment(parsed.apartment || "");
                    setCity(parsed.city || "");
                    setState(parsed.state || "");
                    setZipCode(parsed.zipCode || "");
                    setPhone(parsed.phone || "");
                    setCountry(parsed.country || "United States");
                    console.log("📝 Auto-filled form fields");
                } catch (error) {
                    console.error("❌ Failed to load saved checkout info:", error);
                }
            } else {
                console.log("ℹ️ No saved checkout info found");
            }
        }
    }, []);

    // Auto-save form data whenever any field changes (real-time save)
    useEffect(() => {
        if (saveInfo && typeof window !== "undefined") {
            // Only save if at least email is filled (basic validation)
            if (email) {
                const checkoutInfo = {
                    email,
                    firstName,
                    lastName,
                    phone,
                    address,
                    apartment,
                    city,
                    state,
                    zipCode,
                    country,
                };
                localStorage.setItem("checkoutInfo", JSON.stringify(checkoutInfo));
                console.log("💾 Auto-saved checkout info");
            }
        }
    }, [email, firstName, lastName, phone, address, apartment, city, state, zipCode, country, saveInfo]);

    // Payment states
    const [isProcessing, setIsProcessing] = useState(false);
    const [paymentError, setPaymentError] = useState<string | null>(null);

    // Payment account notification state
    const [accountNotification, setAccountNotification] = useState<{
        type: "success" | "warning" | "error";
        message: string;
    } | null>(null);

    // Session ID for cart tracking
    const [sessionId] = useState(() => {
        if (typeof window !== "undefined") {
            let id = sessionStorage.getItem('checkoutSessionId');
            if (!id) {
                id = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
                sessionStorage.setItem('checkoutSessionId', id);
            }
            return id;
        }
        return `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    });

    // Set initial products if provided (from /pay route)
    useEffect(() => {
        if (initialProducts && initialProducts.length > 0) {
            setContextProducts(initialProducts);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialProducts]);

    // Decode data from query parameter on mount (from /checkout route)
    useEffect(() => {
        const encodedData = searchParams.get("data");

        if (encodedData) {
            const decoded = decodeCheckoutData(encodedData);

            if (decoded) {
                setContextProducts(decoded.products);
                setStoreId(decoded.storeId);
                setRedirectUrl(decoded.redirectUrl);
                setMetadata(decoded.metadata);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    // Fetch Stripe account ID when storeId is available
    useEffect(() => {
        const fetchStripeAccount = async () => {
            if (!storeId) return;
            console.log("🔍 Fetching Stripe Connect account for storeId:", storeId);
            const accountResponse = await shopQuantumPaymentDirectService.getPaymentByStoreId(storeId);
            console.log("📋 Account Response:", {
                success: accountResponse.success,
                hasPaymentRecord: !!accountResponse.data?.paymentRecord,
                status: accountResponse.data?.paymentRecord?.status,
                accountId: accountResponse.data?.paymentRecord?.account_stripe_id,
                adminAccountId: accountResponse.data?.paymentRecordAdmin?.account_stripe_id
            });

            if (accountResponse.success && accountResponse.data) {
                const { paymentRecord, paymentRecordAdmin } = accountResponse.data;

                // If store has payment record and it's active, use it
                if (paymentRecord && paymentRecord.status === "active") {
                    const fetchedStripeAccountId = paymentRecord.account_stripe_id;
                    setStripeAccountId(fetchedStripeAccountId);
                    console.log("✅ Using store Stripe Connect account:", fetchedStripeAccountId);
                    setAccountNotification({
                        type: "success",
                        message: "Payment account connected successfully"
                    });
                }
                // If payment record is pending or doesn't exist, use admin fallback
                else if (paymentRecordAdmin) {
                    const adminAccountId = paymentRecordAdmin.account_stripe_id;
                    setStripeAccountId(adminAccountId);

                    if (paymentRecord && paymentRecord.status === "pending") {
                        console.warn("⚠️ Store payment account is pending, using admin fallback:", adminAccountId);
                    } else {
                        console.log("🔄 No store payment record, using admin fallback account:", adminAccountId);
                    }

                    setAccountNotification({
                        type: "warning",
                        message: "Store payment setup pending. Using platform account for checkout."
                    });
                } else {
                    console.error("❌ No payment account available");
                    setAccountNotification({
                        type: "error",
                        message: "No payment account available. Please contact store support."
                    });
                }
            } else {
                console.error("❌ Failed to fetch payment account:", accountResponse.error);
                setAccountNotification({
                    type: "error",
                    message: accountResponse.error || "Failed to fetch payment account. Please contact store support."
                });
            }
        };

        fetchStripeAccount();
    }, [storeId]);

    // Auto-hide notification after 5 seconds
    useEffect(() => {
        if (accountNotification) {
            const timer = setTimeout(() => {
                setAccountNotification(null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [accountNotification]);

    // Note: Order and items are created only after payment success
    // No pre-creation needed anymore

    // Empty cart state
    if (products.length === 0) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="text-center max-w-md mx-auto p-6">
                    <div className="text-gray-500 mb-4">
                        <svg
                            className="w-16 h-16 mx-auto"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-lg font-semibold text-white mb-2">
                        Loading Cart...
                    </h2>
                    <p className="text-gray-400 mb-4">
                        Please wait while we load your items
                    </p>
                </div>
            </div>
        );
    }

    // Calculate total
    const total = getTotal();

    return (
        <StripeWrapper amount={total} currency="usd">
            {accountNotification && (
                <div className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-lg shadow-lg ${accountNotification.type === "success" ? "bg-green-500" :
                    accountNotification.type === "warning" ? "bg-yellow-500" :
                        "bg-red-500"
                    } text-white`}>
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                            {accountNotification.type === "success" && (
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            )}
                            {accountNotification.type === "warning" && (
                                <AlertCircle className="w-6 h-6" />
                            )}
                            {accountNotification.type === "error" && (
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            )}
                        </div>
                        <div className="flex-1">
                            <p className="font-medium">{accountNotification.message}</p>
                        </div>
                        <button
                            onClick={() => setAccountNotification(null)}
                            className="flex-shrink-0 hover:opacity-80"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}
            <CheckoutForm
                storeId={storeId}
                redirectUrl={redirectUrl}
                metadata={metadata}
                stripeAccountId={stripeAccountId}
                email={email}
                setEmail={setEmail}
                firstName={firstName}
                setFirstName={setFirstName}
                lastName={lastName}
                setLastName={setLastName}
                address={address}
                setAddress={setAddress}
                apartment={apartment}
                setApartment={setApartment}
                city={city}
                setCity={setCity}
                state={state}
                setState={setState}
                zipCode={zipCode}
                setZipCode={setZipCode}
                phone={phone}
                setPhone={setPhone}
                country={country}
                setCountry={setCountry}
                saveInfo={saveInfo}
                setSaveInfo={setSaveInfo}
                isProcessing={isProcessing}
                setIsProcessing={setIsProcessing}
                paymentError={paymentError}
                setPaymentError={setPaymentError}
                sessionId={sessionId}
            />
        </StripeWrapper>
    );
}

interface CheckoutFormProps {
    storeId?: string;
    redirectUrl?: string;
    metadata?: Record<string, any>;
    stripeAccountId?: string;
    email: string;
    setEmail: (value: string) => void;
    firstName: string;
    setFirstName: (value: string) => void;
    lastName: string;
    setLastName: (value: string) => void;
    address: string;
    setAddress: (value: string) => void;
    apartment: string;
    setApartment: (value: string) => void;
    city: string;
    setCity: (value: string) => void;
    state: string;
    setState: (value: string) => void;
    zipCode: string;
    setZipCode: (value: string) => void;
    phone: string;
    setPhone: (value: string) => void;
    country: string;
    setCountry: (value: string) => void;
    saveInfo: boolean;
    setSaveInfo: (value: boolean) => void;
    isProcessing: boolean;
    setIsProcessing: (value: boolean) => void;
    paymentError: string | null;
    setPaymentError: (value: string | null) => void;
    sessionId: string;
}

function CheckoutForm({
    storeId,
    redirectUrl,
    metadata,
    stripeAccountId,
    email,
    setEmail,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    address,
    setAddress,
    apartment,
    setApartment,
    city,
    setCity,
    state,
    setState,
    zipCode,
    setZipCode,
    phone,
    setPhone,
    country,
    setCountry,
    saveInfo,
    setSaveInfo,
    isProcessing,
    setIsProcessing,
    paymentError,
    setPaymentError,
    sessionId,
}: CheckoutFormProps) {
    const stripe = useStripe();
    const elements = useElements();
    const { products, getTotal } = useProducts();

    const clearError = () => {
        if (paymentError) {
            setPaymentError(null);
        }
    };

    // Handle Express Checkout (Apple Pay, Google Pay, Link)
    const handleExpressCheckout = async (event: StripeExpressCheckoutElementConfirmEvent) => {
        if (!stripe || !elements) {
            setPaymentError("Payment system not ready. Please refresh the page.");
            return;
        }

        if (!stripeAccountId) {
            setPaymentError("Store payment account not configured. Please contact support.");
            return;
        }

        setIsProcessing(true);
        setPaymentError(null);

        try {
            const totalAmount = getTotal();

            console.log("⚡ Creating Payment Intent (Express Checkout)");
            console.log("📧 Express Checkout email:", event.billingDetails?.email);

            // Get customer email (optional for Express Checkout)
            const customerEmail = event.billingDetails?.email || email || "";

            // Create Payment Intent
            const piResponse = await fetch("/api/stripe/create-payment-intent", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    amount: Math.round(totalAmount * 100),
                    currency: "usd",
                    customerEmail: customerEmail,
                    stripeAccountId: stripeAccountId,
                    metadata: {
                        storeId: storeId,
                        sessionId: sessionId,
                        expressCheckout: "true",
                        ...metadata,
                    },
                }),
            });

            const piData = await piResponse.json();

            if (!piData.success || !piData.clientSecret) {
                throw new Error(piData.error || "Failed to create payment intent");
            }

            console.log("✅ Payment Intent created");

            // Build return URL
            const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
            const returnUrl = redirectUrl
                ? (redirectUrl.startsWith('http') ? redirectUrl : `${baseUrl}${redirectUrl}`)
                : `${baseUrl}/success`;

            // Confirm payment
            const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
                clientSecret: piData.clientSecret,
                elements,
                confirmParams: {
                    return_url: returnUrl,
                },
                redirect: "if_required",
            });

            if (confirmError) {
                throw new Error(confirmError.message || "Express checkout payment failed");
            }

            if (!paymentIntent) {
                throw new Error("Payment intent not found after confirmation");
            }

            console.log("✅ Express checkout payment succeeded");
            console.log("📋 Express Checkout billing details:", event.billingDetails);

            // Extract name from Express Checkout
            // event.billingDetails.name is usually the full name from wallet
            const fullName = event.billingDetails?.name || "";
            const nameParts = fullName.split(" ");
            const expressFirstName = nameParts.length > 0 ? nameParts[0] : "Express";
            const expressLastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "Checkout";

            // Create order
            const orderResponse = await fetch("/api/orders/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    paymentIntentId: paymentIntent.id,
                    items: products,
                    customer: {
                        email: customerEmail,
                        firstName: expressFirstName || firstName || "Express",
                        lastName: expressLastName || lastName || "Checkout",
                        phone: event.billingDetails?.phone || phone || "",
                        address: event.billingDetails?.address?.line1 || address || "N/A",
                        city: event.billingDetails?.address?.city || city || "N/A",
                        state: event.billingDetails?.address?.state || state || "N/A",
                        country: event.billingDetails?.address?.country || country || "US",
                        postalCode: event.billingDetails?.address?.postal_code || zipCode || "00000",
                    },
                    total: totalAmount,
                    currency: "usd",
                    storeId: storeId,
                    metadata: {
                        ...metadata,
                        expressCheckout: true,
                        stripeAccountId: stripeAccountId,
                    },
                }),
            });

            const orderData = await orderResponse.json();

            // Check if order creation was successful
            if (!orderData.success) {
                throw new Error(orderData.error || "Failed to create order");
            }

            console.log("✅ Order created successfully:", orderData.id);

            // Only redirect to success page if order creation succeeded
            const params = new URLSearchParams({
                orderId: orderData.id || "unknown",
                paymentId: paymentIntent.id,
                paymentIntentId: piData.paymentIntentId || paymentIntent.id,
                stripeAccountId: stripeAccountId || "",
                amount: totalAmount.toString(),
                currency: "usd",
                status: "completed",
                email: customerEmail,
            });

            window.location.href = "/success?" + params.toString();
        } catch (error: unknown) {
            console.error("❌ Express checkout error:", error);
            setPaymentError(
                error instanceof Error
                    ? error.message
                    : "Express checkout failed. Please try again."
            );
        } finally {
            setIsProcessing(false);
        }
    };

    const handlePlaceOrder = async () => {
        // Validate Gmail requirement first
        if (!email || !email.toLowerCase().endsWith('@gmail.com')) {
            setPaymentError("Please enter a valid Gmail address in the Contact field.");
            return;
        }

        // Validate required fields
        const missingFields = [];
        if (!firstName) missingFields.push("First name");
        if (!lastName) missingFields.push("Last name");
        if (!address) missingFields.push("Address");
        if (!city) missingFields.push("City");
        if (!state) missingFields.push("State");
        if (!zipCode) missingFields.push("ZIP code");
        if (!phone) missingFields.push("Phone");

        if (missingFields.length > 0) {
            setPaymentError(
                `Please fill in the following required fields: ${missingFields.join(", ")}`
            );
            return;
        }

        if (!stripe || !elements) {
            setPaymentError("Payment system not ready. Please refresh the page.");
            return;
        }

        if (!stripeAccountId) {
            setPaymentError("Store payment account not configured. Please contact support.");
            return;
        }

        setIsProcessing(true);
        setPaymentError(null);

        try {
            const totalAmount = getTotal();

            console.log("🚀 Creating Payment Intent");

            // Create Payment Intent
            const piResponse = await fetch("/api/stripe/create-payment-intent", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    amount: Math.round(totalAmount * 100),
                    currency: "usd",
                    customerEmail: email,
                    stripeAccountId: stripeAccountId,
                    metadata: {
                        storeId: storeId,
                        sessionId: sessionId,
                        ...metadata,
                    },
                }),
            });

            const piData = await piResponse.json();

            if (!piData.success || !piData.clientSecret) {
                throw new Error(piData.error || "Failed to create payment intent");
            }

            console.log("✅ Payment Intent created");

            // Submit elements
            const { error: submitError } = await elements.submit();
            if (submitError) {
                throw new Error(submitError.message || "Failed to submit payment details");
            }

            // Build return URL
            const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
            const returnUrl = redirectUrl
                ? (redirectUrl.startsWith('http') ? redirectUrl : `${baseUrl}${redirectUrl}`)
                : `${baseUrl}/success`;

            // Confirm payment
            const { error, paymentIntent } = await stripe.confirmPayment({
                clientSecret: piData.clientSecret,
                elements,
                confirmParams: {
                    return_url: returnUrl,
                },
                redirect: "if_required",
            }) as any;

            if (error) {
                throw new Error(error.message || "Payment failed");
            }

            if (!paymentIntent) {
                throw new Error("Payment intent not found after confirmation");
            }

            console.log("✅ Payment succeeded");

            // Create order
            const orderResponse = await fetch("/api/orders/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    paymentIntentId: paymentIntent.id,
                    items: products,
                    customer: {
                        email,
                        firstName,
                        lastName,
                        phone,
                        address: `${address}${apartment ? `, ${apartment}` : ""}`,
                        city,
                        state,
                        country,
                        postalCode: zipCode,
                    },
                    total: totalAmount,
                    currency: "usd",
                    storeId: storeId,
                    metadata: {
                        ...metadata,
                        stripeAccountId: stripeAccountId,
                    },
                }),
            });

            const orderData = await orderResponse.json();
            console.log("📋 Order response:", orderData);

            // Check if order creation was successful
            if (!orderData.success) {
                throw new Error(orderData.error || "Failed to create order");
            }

            console.log("✅ Order created successfully:", orderData.id);

            // Only redirect to success page if order creation succeeded
            const params = new URLSearchParams({
                orderId: orderData.id || "unknown",
                paymentId: paymentIntent.id,
                paymentIntentId: piData.paymentIntentId || paymentIntent.id,
                stripeAccountId: stripeAccountId || "",
                amount: totalAmount.toString(),
                currency: "usd",
                status: "completed",
                email: email,
            });

            window.location.href = "/success?" + params.toString();

        } catch (error) {
            console.error("❌ Payment error:", error);
            setPaymentError(
                error instanceof Error
                    ? error.message
                    : "Payment failed. Please try again."
            );
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-950">
            {/* Header */}
            <div className="bg-gray-900 border-b border-gray-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <div className="text-gray-400 text-sm flex items-center gap-2">
                            <Lock className="w-4 h-4" />
                            <span>Secure Checkout</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column - Form */}
                    <div className="space-y-6">
                        {/* Express Checkout */}
                        {stripeAccountId && (
                            <div className="bg-gray-900 p-6 rounded-lg border border-gray-800 shadow-xl">
                                <h2 className="text-xl font-bold mb-2 text-white flex items-center gap-2">
                                    Express Checkout
                                </h2>
                                <p className="text-sm text-gray-400 mb-4">
                                    Pay faster with Apple Pay, Google Pay, or Link
                                </p>

                                {/* Show Express Checkout only if email is valid */}
                                {email && email.toLowerCase().endsWith('@gmail.com') ? (
                                    <div className="express-checkout-element">
                                        <ExpressCheckoutElement
                                            onReady={({ availablePaymentMethods }) => {
                                                console.log("Available methods:", availablePaymentMethods);
                                                // Dòng log này cho bạn biết phương thức nào thực sự khả dụng
                                                // trên thiết bị + trình duyệt của khách hàng
                                            }}
                                            onConfirm={handleExpressCheckout}
                                            options={{
                                                buttonType: {
                                                    applePay: 'buy',
                                                    googlePay: 'buy',
                                                },
                                                buttonTheme: {
                                                    applePay: 'black',
                                                    googlePay: 'black',
                                                },
                                                buttonHeight: 48,
                                                paymentMethods: {
                                                    applePay: 'always',
                                                    googlePay: 'always',
                                                    link: 'auto',
                                                },
                                            }}
                                        />
                                    </div>
                                ) : (
                                    <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
                                        <AlertCircle className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                                        <p className="text-sm text-gray-400">
                                            Please enter a Gmail address in the Contact field below to use Express Checkout
                                        </p>
                                    </div>
                                )}

                                <div className="relative my-6">
                                    <div className="absolute inset-0 flex items-center">
                                        <div className="w-full border-t border-gray-700" />
                                    </div>
                                    <div className="relative flex justify-center text-sm">
                                        <span className="px-2 bg-gray-900 text-gray-400">OR</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Contact */}
                        <div className="bg-gray-900 p-6 rounded-lg border border-gray-800 shadow-xl">
                            <h2 className="text-xl font-bold mb-4 text-white">
                                Contact <span className="text-red-500">*</span>
                            </h2>
                            <div className="space-y-2">
                                <Input
                                    type="email"
                                    placeholder="Email (Gmail required)"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        clearError();
                                    }}
                                    required
                                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                />
                                {email && !email.toLowerCase().endsWith('@gmail.com') && (
                                    <p className="text-xs text-red-400 flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" />
                                        Please use a Gmail address
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Delivery */}
                        <div className="bg-gray-900 p-6 rounded-lg border border-gray-800 shadow-xl">
                            <h2 className="text-xl font-bold mb-4 text-white">Delivery Address</h2>
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <Input
                                        placeholder="First name"
                                        value={firstName}
                                        onChange={(e) => {
                                            setFirstName(e.target.value);
                                            clearError();
                                        }}
                                        className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                    />
                                    <Input
                                        placeholder="Last name"
                                        value={lastName}
                                        onChange={(e) => {
                                            setLastName(e.target.value);
                                            clearError();
                                        }}
                                        className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                    />
                                </div>

                                <Input
                                    placeholder="Address"
                                    value={address}
                                    onChange={(e) => {
                                        setAddress(e.target.value);
                                        clearError();
                                    }}
                                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                />

                                <Input
                                    placeholder="Apartment, suite, etc. (optional)"
                                    value={apartment}
                                    onChange={(e) => setApartment(e.target.value)}
                                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                />

                                <div className="grid grid-cols-2 gap-4">
                                    <Input
                                        placeholder="City"
                                        value={city}
                                        onChange={(e) => {
                                            setCity(e.target.value);
                                            clearError();
                                        }}
                                        className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                    />
                                    <Input
                                        placeholder="State"
                                        value={state}
                                        onChange={(e) => {
                                            setState(e.target.value);
                                            clearError();
                                        }}
                                        className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <Input
                                        placeholder="ZIP code"
                                        value={zipCode}
                                        onChange={(e) => {
                                            setZipCode(e.target.value);
                                            clearError();
                                        }}
                                        className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                    />
                                    <Input
                                        placeholder="Country"
                                        value={country}
                                        onChange={(e) => setCountry(e.target.value)}
                                        className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                    />
                                </div>

                                <Input
                                    placeholder="Phone number"
                                    value={phone}
                                    onChange={(e) => {
                                        setPhone(e.target.value);
                                        clearError();
                                    }}
                                    className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                                />
                            </div>
                        </div>

                        {/* Payment */}
                        <div className="bg-gray-900 p-6 rounded-lg border border-gray-800 shadow-xl">
                            <h2 className="text-xl font-bold mb-2 text-white">Payment Method</h2>
                            <p className="text-sm text-gray-400 mb-4">
                                All transactions are secure and encrypted.
                            </p>
                            <PaymentMethods />
                        </div>

                        {/* Remember Me */}
                        <div className="bg-gray-900 p-6 rounded-lg border border-gray-800 shadow-xl">
                            <div className="flex items-start gap-3">
                                <Checkbox
                                    checked={saveInfo}
                                    onCheckedChange={(checked: boolean) =>
                                        setSaveInfo(checked)
                                    }
                                    className="mt-1 border-gray-700"
                                />
                                <label className="text-sm text-gray-300">
                                    Save my information for faster checkout
                                </label>
                            </div>
                        </div>

                        {/* Payment Error Display */}
                        {paymentError && (
                            <div className="bg-red-950/50 border border-red-900 rounded-lg p-4">
                                <div className="flex gap-3">
                                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                                    <p className="text-sm text-red-300">
                                        {paymentError}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Place Order Button */}
                        <Button
                            className="w-full h-14 text-base font-semibold bg-blue-600 hover:bg-blue-700"
                            onClick={handlePlaceOrder}
                            disabled={isProcessing || getTotal() === 0}
                        >
                            {isProcessing ? (
                                <div className="flex items-center justify-center gap-3">
                                    <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>Processing Payment...</span>
                                </div>
                            ) : (
                                <span>Pay ${getTotal().toFixed(2)} USD</span>
                            )}
                        </Button>
                    </div>

                    {/* Right Column - Order Summary */}
                    <div>
                        <OrderSummary />
                    </div>
                </div>
            </div>
        </div>
    );
}
