"use client";

import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { ReactNode } from "react";

// Validate Stripe key before loading
const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
if (!stripeKey) {
    console.error("❌ NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not defined");
} else if (stripeKey === "pk_test_your_key_here") {
    console.warn("⚠️ Using placeholder Stripe key. Please update .env.local with your actual Stripe publishable key.");
}

// Load Stripe with error handling
const stripePromise = stripeKey && stripeKey !== "pk_test_your_key_here"
    ? loadStripe(stripeKey).catch((error) => {
          console.error("❌ Failed to load Stripe:", error);
          return null;
      })
    : Promise.resolve(null);

interface StripeWrapperProps {
    children: ReactNode;
    clientSecret?: string;
    amount?: number;
    currency?: string;
}

export function StripeWrapper({
    children,
    clientSecret,
    amount,
    currency = "usd",
}: StripeWrapperProps) {
    // Show error if Stripe key is not available or is placeholder
    if (!stripeKey || stripeKey === "pk_test_your_key_here") {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-gray-900 rounded-lg border border-gray-800 p-6 text-center">
                    <div className="text-red-500 mb-4">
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
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold text-white mb-2">
                        Payment System Configuration Error
                    </h2>
                    <p className="text-gray-400 mb-4">
                        Stripe payment system is not properly configured.
                    </p>
                    <div className="text-left bg-gray-800/50 rounded p-4 mb-4">
                        <p className="text-sm text-gray-300 mb-2 font-semibold">To fix this:</p>
                        <ol className="text-sm text-gray-400 list-decimal list-inside space-y-1">
                            <li>Copy your Stripe publishable key from <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline">Stripe Dashboard</a></li>
                            <li>Update <code className="bg-gray-700 px-1 rounded text-xs">.env.local</code> file</li>
                            <li>Replace <code className="bg-gray-700 px-1 rounded text-xs">pk_test_your_key_here</code></li>
                            <li>Restart the dev server</li>
                        </ol>
                    </div>
                    <p className="text-xs text-gray-500 font-mono">
                        {!stripeKey ? "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY not found" : "Using placeholder key"}
                    </p>
                </div>
            </div>
        );
    }

    // Configure Elements with proper options (Dark Mode)
    const options = amount
        ? {
              mode: "payment" as const,
              amount: Math.round(amount * 100), // Convert to cents
              currency: currency.toLowerCase(),
              appearance: {
                  theme: "night" as const,
                  variables: {
                      colorPrimary: "#3b82f6",
                      colorBackground: "#1f2937",
                      colorText: "#ffffff",
                      colorDanger: "#ef4444",
                      fontFamily: "system-ui, sans-serif",
                      spacingUnit: "4px",
                      borderRadius: "6px",
                  },
              },
              locale: "en" as const,
          }
        : {
              appearance: {
                  theme: "night" as const,
                  variables: {
                      colorPrimary: "#3b82f6",
                      colorBackground: "#1f2937",
                      colorText: "#ffffff",
                      colorDanger: "#ef4444",
                      fontFamily: "system-ui, sans-serif",
                      spacingUnit: "4px",
                      borderRadius: "6px",
                  },
              },
              locale: "en" as const,
          };

    return (
        <Elements stripe={stripePromise} options={options}>
            {children}
        </Elements>
    );
}
