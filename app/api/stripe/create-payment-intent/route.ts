import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const apiUrl =
            process.env.NEXT_PUBLIC_API_URL || "https://api.shopquantum.ai";

        const response = await fetch(
            `${apiUrl}/stripe-checkout/create-payment-intent`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Origin": request.nextUrl.origin,
                },
                body: JSON.stringify(body),
            },
        );

        const data = await response.json();
        return NextResponse.json(data, { status: response.status });
    } catch (error: unknown) {
        console.error("❌ Error in create-payment-intent API route:", error);
        return NextResponse.json(
            {
                success: false,
                error: "Failed to create payment intent",
                details:
                    error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
        );
    }
}
