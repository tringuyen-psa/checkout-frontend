export interface ShopQuantumPaymentRecord {
    id: string;
    merchant_id: string;
    store_id: string;
    account_stripe_id: string;
    status: "active" | "inactive" | "pending" | "suspended";
    created_at: string;
    updated_at: string;
}

export interface StripeAccountDetails {
    id: string;
    email?: string;
    business_profile?: any;
    country?: string;
    default_currency?: string;
    type?: string;
    business_type?: string;
    charges_enabled: boolean;
    payouts_enabled: boolean;
    created?: number;
}

export interface GetPaymentByStoreIdResponse {
    success: boolean;
    data?: {
        paymentRecord: ShopQuantumPaymentRecord | null;
        paymentRecordAdmin: ShopQuantumPaymentRecord;
        stripeAccount?: StripeAccountDetails;
        isNewAccount?: boolean;
    };
    message?: string;
    error?: string;
    details?: string;
}

class ShopQuantumPaymentDirectService {
    private apiUrl: string;

    constructor() {
        this.apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:29000";
    }

    /**
     * Get payment record by store ID
     */
    async getPaymentByStoreId(
        storeId: string,
    ): Promise<GetPaymentByStoreIdResponse> {
        try {
            if (!storeId) {
                throw new Error("Store ID is required");
            }
            console.log("Fetching backend storeId:", storeId);
            const response = await fetch(
                `${this.apiUrl}/shopquantum-payments-direct/store/${storeId}`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        "Origin": typeof window !== 'undefined' ? window.location.origin : '',
                    },
                }
            );

            const data = await response.json();
            return data;
        } catch (error: any) {
            console.error("Error getting payment by store ID:", error);
            return {
                success: false,
                error: "Failed to get payment record",
                details: error.message,
            };
        }
    }
}

export default new ShopQuantumPaymentDirectService();
