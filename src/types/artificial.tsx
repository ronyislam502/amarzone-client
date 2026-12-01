export interface TProductContentInput {
    title?: string;
    category?: string;
    brand?: string;
    features?: string[] | string;
    imageUrl?: string;
    image?: string;
    specifications?: Record<string, any> | Array<{ key: string; value: string }>;
    targetAudience?: string;
    tone?: string;
    keywords?: string[];
}

export interface TProductContentOutput {
    title?: string;
    brand?: string;
    features?: string[];
    bulletFeatures: string[];
    tags: string[];
    suggestedDepartment?: string;
    suggestedCategory?: string;
    shortDescription: string;
    longDescription: string;
    seoTitle: string;
    seoDescription: string;
    keywords: string[];
    imageUrl?: string;
    department?: string;
    category?: string;
    description?: string;
}

export type TShoppingSortOption =
    | "relevance"
    | "price_asc"
    | "price_desc"
    | "rating_desc"
    | "newest";

export type TShoppingAssistantIntent =
    | "search"
    | "comparison"
    | "recommendation"
    | "general_inquiry"
    | "support"
    | "PRODUCT_SEARCH"
    | "FILTER_REFINE"
    | "PRODUCT_DETAIL_QA"
    | "CLARIFICATION_NEEDED";

export interface TShoppingAssistantFilters {
    department?: string | null;
    category?: string | null;
    categories?: string[];
    brand?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    currency?: string | null;
    keywords?: string[];
    attributes?: string[];
    rating?: number | null;
    minRating?: number | null;
    inStockOnly?: boolean;
    sortBy?: TShoppingSortOption | null;
}

export interface TShoppingAssistantProduct {
    _id: string;
    variantId: string;
    productId: string;
    title: string;
    brand: string;
    thumbnail: string;
    images: string[];
    asin: string;
    sku: string;
    department?: { _id: string; name: string } | string;
    category?: { _id: string; name: string } | string;
    attributes: Array<{ type: string; value: string }>;
    features: string[];
    tags: string[];
    price: number;
    rating: number;
    totalReviews: number;
    isBuyBoxEligible: boolean;
    isBestSeller?: boolean;
    vendorId: string | null;
    fulfillmentBy?: string;
    shippingTime?: number;
    availableStock?: number;
    inStock: boolean;
    sellerCount: number;
    productUrl?: string;
}

export interface TShoppingAssistantPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface TShoppingAssistantInput {
    message: string;
    chatHistory?: Array<{ role: "system" | "user" | "assistant"; content: string }>;
    context?: {
        category?: string | null;
        budget?: number | null;
        currency?: string | null;
        preferredBrands?: string[];
        userPreferences?: Record<string, unknown>;
        currentProductId?: string | null;
        activeFilters?: TShoppingAssistantFilters | null;
        lastShownVariantIds?: string[];
    };
    filters?: TShoppingAssistantFilters;
    pagination?: {
        page?: number;
        limit?: number;
    };
}

export interface TProductComparisonItem {
    item: string;
    pros: string[];
    cons: string[];
    verdict: string;
}

export interface TShoppingAssistantOutput {
    reply: string;
    intent: TShoppingAssistantIntent;
    products?: TShoppingAssistantProduct[];
    appliedFilters?: TShoppingAssistantFilters;
    pagination?: TShoppingAssistantPagination;
    clarificationQuestion?: string | null;
    extractedCriteria?: {
        department?: string;
        category?: string;
        minPrice?: number;
        maxPrice?: number;
        currency?: string;
        brand?: string;
        keywords?: string[];
        attributes?: string[];
        minRating?: number;
        sortBy?: TShoppingSortOption;
        keyAttributes?: Record<string, string>;
    };
    suggestions: string[];
    comparisons?: TProductComparisonItem[];
    recommendedCategories?: string[];
}

export interface TReviewModerationInput {
    reviewText: string;
    rating: number;
    productTitle?: string;
}

export interface TReviewModerationOutput {
    isAppropriate: boolean;
    sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | "MIXED";
    flaggedReasons: string[];
    moderationConfidence: number;
}

export interface TFraudAnalysisInput {
    userId: string;
    orderAmount: number;
    paymentMethod: string;
    shippingAddress: Record<string, any>;
    billingAddress: Record<string, any>;
    recentAttemptsCount?: number;
}

export interface TFraudAnalysisOutput {
    riskScore: number;
    riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    riskFactors: string[];
    recommendedAction: "ALLOW" | "REVIEW" | "BLOCK";
}

export interface TDashboardInsightsInput {
    stats: Record<string, any>;
    timeframe?: "daily" | "weekly" | "monthly" | "yearly" | "custom";
    focusArea?: "all" | "revenue" | "operations" | "vendor_performance" | "customer_satisfaction";
    comparisonTimeframe?: string;
}

export interface TDashboardInsightsOutput {
    executiveSummary: string;
    businessInsights: Array<{ category: string; observation: string; impact: string } | string>;
    recommendations: Array<{
        title: string;
        action: string;
        priority: "HIGH" | "MEDIUM" | "LOW";
        expectedImpact: string;
    }>;
    warnings: Array<{
        alert: string;
        severity: "CRITICAL" | "WARNING" | "INFO";
        metricTrigger: string;
        suggestedRemediation: string;
    }>;
    growthOpportunities: Array<{
        opportunity: string;
        estimatedPotential: string;
        actionableNextStep: string;
    }>;
    naturalLanguageReport: string;
}