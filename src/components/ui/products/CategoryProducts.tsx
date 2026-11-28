"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import AZProductsPage from "@/components/shared/AZProductsPage";
import { useAllCategoriesQuery } from "@/redux/features/category/categoryApi";
import { useAllVariantsProductsByCategoryQuery } from "@/redux/features/variant/variantApi";

interface CategoryProductsProps {
    categoryId?: string;
}

const CategoryProducts: React.FC<CategoryProductsProps> = ({ categoryId: propCatId }) => {
    const params = useParams();
    const searchParams = useSearchParams();
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(15);
    const [filters, setFilters] = useState<any>({
        search: searchParams.get("search") || "",
        department: searchParams.get("department") || "",
        category: propCatId || searchParams.get("category") || "",
        brand: "",
        minPrice: "",
        maxPrice: "",
        rating: null,
        sort: "",
    });

    const rawParam =
        propCatId ||
        params?.slug ||
        params?.id ||
        (params as any)?.["category.name"] ||
        searchParams.get("category") ||
        "";
    const categorySlug = rawParam ? decodeURIComponent(String(rawParam)) : "";

    const { data: categoriesData, isLoading: isCatListLoading } = useAllCategoriesQuery({ limit: 200 });
    const currentCategory = categoriesData?.data?.find(
        (cat: any) =>
            cat._id === categorySlug ||
            cat.name?.toLowerCase() === categorySlug.toLowerCase()
    );

    const catId =
        currentCategory?._id ||
        (categorySlug && /^[a-f0-9]{24}$/i.test(categorySlug) ? categorySlug : undefined);

    // Reset pagination and filter state when navigating between categories
    useEffect(() => {
        setPage(1);
        setFilters((prev: any) => ({
            ...prev,
            category: catId || "",
            department: searchParams.get("department") || "",
            search: searchParams.get("search") || "",
        }));
    }, [catId, searchParams]);

    const {
        data: catProductsData,
        isLoading: isProductsLoading,
        isFetching,
        isError,
        refetch,
    } = useAllVariantsProductsByCategoryQuery(
        {
            id: catId,
            page,
            limit,
            search: filters.search || undefined,
            sort: filters.sort || undefined,
            department: filters.department || undefined,
            brand: filters.brand || undefined,
            minPrice: filters.minPrice || undefined,
            maxPrice: filters.maxPrice || undefined,
            rating: filters.rating !== null ? filters.rating : undefined,
        },
        { skip: !catId }
    );

    const rawProducts = (catProductsData?.data || []).slice(0, limit);
    const apiMeta = catProductsData?.meta;
    const meta = apiMeta
        ? {
            ...apiMeta,
            limit,
            totalPage: Math.ceil((apiMeta.total ?? 0) / limit),
        }
        : undefined;

    return (
        <div className="w-full">
            {currentCategory && (
                <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                        <Link href="/" className="hover:text-[#0071dc] hover:underline">
                            Home
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        <Link href="/products" className="hover:text-[#0071dc] hover:underline">
                            Products
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">{currentCategory.name}</span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        {currentCategory.name}
                    </h1>
                </div>
            )}

            <AZProductsPage
                products={rawProducts}
                isLoading={isCatListLoading || isProductsLoading}
                isFetching={isFetching}
                isError={isError}
                refetch={refetch}
                page={page}
                setPage={setPage}
                limit={limit}
                setLimit={(newLimit) => { setLimit(newLimit); setPage(1); }}
                meta={meta}
                filters={{ ...filters, category: catId || "" }}
                onFiltersChange={(newFilters) => {
                    setFilters(newFilters);
                    setPage(1);
                }}
            />
        </div>
    );
};

export default CategoryProducts;
