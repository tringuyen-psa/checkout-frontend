"use client";

import { useProducts } from "@/contexts/ProductContext";
import Image from "next/image";

export function OrderSummary() {
    const { products, getTotal } = useProducts();

    return (
        <div className="bg-gray-900 p-6 rounded-lg border border-gray-800 sticky top-8">
            <h2 className="text-xl font-bold mb-6 text-white flex items-center gap-2">
                <svg
                    className="w-5 h-5 text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                    />
                </svg>
                Order Summary
            </h2>

            {/* Products */}
            <div className="space-y-4 mb-6">
                {products.map((product) => (
                    <div
                        key={product.id}
                        className="flex gap-4 p-3 bg-gray-800/50 rounded-lg border border-gray-700/50 hover:border-gray-600 transition-colors"
                    >
                        <div className="w-16 h-16 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0 ring-1 ring-gray-700">
                            {product.image ? (
                                <Image
                                    src={product.image}
                                    alt={product.name}
                                    width={64}
                                    height={64}
                                    className="rounded-lg object-cover"
                                />
                            ) : (
                                <div className="text-gray-600 text-xs text-center">
                                    No image
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <h3 className="font-medium text-white">
                                {product.name}
                            </h3>
                            <p className="text-sm text-gray-400">
                                Quantity: {product.quantity}
                            </p>
                        </div>
                        <div className="text-white font-medium">
                            ${(product.price * product.quantity).toFixed(2)}
                        </div>
                    </div>
                ))}
            </div>

            {/* Subtotal */}
            <div className="border-t border-gray-800 pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Subtotal</span>
                    <span className="text-white">${getTotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Shipping</span>
                    <span className="text-gray-500">
                        Calculated at next step
                    </span>
                </div>
            </div>

            {/* Total */}
            <div className="border-t border-gray-700 mt-4 pt-4">
                <div className="flex justify-between items-center">
                    <span className="text-xl font-bold text-white">Total</span>
                    <span className="text-2xl font-bold text-white">
                        <span className="text-sm text-gray-400 mr-2 font-normal">
                            USD
                        </span>
                        ${getTotal().toFixed(2)}
                    </span>
                </div>
            </div>
        </div>
    );
}
