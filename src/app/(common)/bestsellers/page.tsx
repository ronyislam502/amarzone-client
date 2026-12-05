import React, { Suspense } from "react";
import BestSellersPage, { BestSellersPageSkeleton } from "@/components/ui/bestsellers/BestSellersPage";

export const metadata = {
    title: "Amazon Best Sellers: The most popular items on Amarzone",
    description: "Our most popular products based on sales. Updated frequently.",
};

export default function BestSellers() {
    return (
        <Suspense fallback={<BestSellersPageSkeleton />}>
            <BestSellersPage />
        </Suspense>
    );
}
