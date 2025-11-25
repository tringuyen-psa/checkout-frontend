import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL =
    process.env.NEXT_PUBLIC_API_URL || "https://api.shopquantum.ai";

export async function POST(request: NextRequest) {
    try {
        const orderData = await request.json();

        console.log("📦 Creating order with data:", {
            paymentIntentId: orderData.paymentIntentId,
            storeId: orderData.storeId,
            itemsCount: orderData.items?.length,
            total: orderData.total,
            customerEmail: orderData.customer?.email,
        });

        // Get merchantId from metadata (required)
        const merchantId = orderData.metadata?.merchantId;

        if (!merchantId) {
            console.error("❌ merchantId is missing in order metadata");
            return NextResponse.json(
                {
                    success: false,
                    error: "merchantId is required in metadata. Please ensure it's included when creating the checkout link.",
                },
                { status: 400 },
            );
        }

        // Generate session ID from paymentIntentId or use existing sessionId
        const sessionId =
            orderData.metadata?.sessionId || orderData.paymentIntentId;

        // Validate items array
        console.log("📋 Items received:", orderData.items);

        if (!orderData.items || orderData.items.length === 0) {
            console.error("❌ No items found in order");
            return NextResponse.json(
                {
                    success: false,
                    error: "No items found. Items array is empty or missing.",
                },
                { status: 400 },
            );
        }

        // Call backend to create order
        const backendResponse = await fetch(
            `${BACKEND_API_URL}/shopquantum-order/create`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": process.env.NEXT_PUBLIC_API_KEY || "",
                    "Origin": request.nextUrl.origin,
                },
                body: JSON.stringify({
                    storeId: orderData.storeId,
                    merchantId: merchantId,
                    sessionId: sessionId,
                    paymentIntentId: orderData.paymentIntentId,
                    customer: orderData.customer,
                    total: orderData.total,
                    currency: orderData.currency || "usd",
                    items: orderData.items,
                    metadata: orderData.metadata,
                }),
            },
        );

        const responseData = await backendResponse.json();

        if (!backendResponse.ok) {
            console.error("❌ Backend error:", responseData);
            return NextResponse.json(
                {
                    success: false,
                    error: responseData.message || "Failed to create order",
                },
                { status: backendResponse.status },
            );
        }

        console.log("✅ Order finalized successfully:", responseData.data);

        return NextResponse.json({
            success: true,
            ...responseData.data,
        });
    } catch (error) {
        console.error("❌ Error creating order:", error);
        return NextResponse.json(
            {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Failed to create order",
            },
            { status: 500 },
        );
    }
}
