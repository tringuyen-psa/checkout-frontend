"use client";

import { PaymentElement } from "@stripe/react-stripe-js";

interface PaymentMethodsProps {
    onReady?: () => void;
}

export function PaymentMethods({ onReady }: PaymentMethodsProps) {
    return (
        <div className="space-y-4">
            <PaymentElement
                options={{
                    layout: "tabs",
                }}
                onReady={onReady}
            />
            <p className="text-xs text-gray-400">
                Your payment information is secure and encrypted.
            </p>
        </div>
    );
}
