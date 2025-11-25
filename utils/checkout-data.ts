import LZString from "lz-string";

export interface CheckoutData {
    products: Array<{
        id: string;
        name: string;
        price: number;
        quantity: number;
        image?: string;
    }>;
    storeId: string;
    redirectUrl?: string;
    metadata?: Record<string, any>;
    stripeAccountId?: string;
}

/**
 * Encode checkout data to compressed base64 string
 */
export function encodeCheckoutData(data: CheckoutData): string {
    try {
        const json = JSON.stringify(data);
        const compressed = LZString.compressToEncodedURIComponent(json);
        return compressed;
    } catch (error) {
        console.error("Failed to encode checkout data:", error);
        throw new Error("Failed to encode checkout data");
    }
}

/**
 * Decode compressed base64 string to checkout data
 */
export function decodeCheckoutData(encoded: string): CheckoutData | null {
    try {
        const decompressed = LZString.decompressFromEncodedURIComponent(encoded);
        if (!decompressed) {
            console.error("Failed to decompress data");
            return null;
        }

        const data = JSON.parse(decompressed) as CheckoutData;

        // Validate required fields
        if (!data.products || !Array.isArray(data.products) || data.products.length === 0) {
            console.error("Invalid products data");
            return null;
        }

        if (!data.storeId) {
            console.error("Missing storeId");
            return null;
        }

        return data;
    } catch (error) {
        console.error("Failed to decode checkout data:", error);
        return null;
    }
}

/**
 * Validate checkout data structure
 */
export function validateCheckoutData(data: any): data is CheckoutData {
    if (!data || typeof data !== "object") {
        return false;
    }

    if (!data.products || !Array.isArray(data.products) || data.products.length === 0) {
        return false;
    }

    if (!data.storeId || typeof data.storeId !== "string") {
        return false;
    }

    // Validate each product
    for (const product of data.products) {
        if (!product.id || typeof product.id !== "string") {
            return false;
        }
        if (!product.name || typeof product.name !== "string") {
            return false;
        }
        if (typeof product.price !== "number" || product.price < 0) {
            return false;
        }
        if (typeof product.quantity !== "number" || product.quantity < 1) {
            return false;
        }
    }

    return true;
}
