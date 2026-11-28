import React, { Suspense } from "react";
import CategoryProducts from "@/components/ui/products/CategoryProducts";

const CategoryPage = () => {
    return (
        <div className="bg-slate-200 min-h-screen">
            <Suspense
                fallback={
                    <div className="min-h-screen bg-slate-200 p-8 text-center text-slate-500">
                        Loading category products...
                    </div>
                }
            >
                <CategoryProducts />
            </Suspense>
        </div>
    );
};

export default CategoryPage;
