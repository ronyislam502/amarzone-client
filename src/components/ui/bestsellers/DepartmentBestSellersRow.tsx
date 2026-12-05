"use client";

import React from "react";
import { useGetBestSellingDepartmentProductsQuery } from "@/redux/features/ranking/rankingApi";
import { TDepartment } from "@/types/department";
import AZProductCard from "@/components/shared/AZProductCard";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselPrevious,
    CarouselNext,
} from "@/components/shared/carousel";

interface DepartmentBestSellersRowProps {
    department: TDepartment;
    onSelectDepartment: (dept: TDepartment) => void;
}

export const DepartmentBestSellersRow: React.FC<DepartmentBestSellersRowProps> = ({
    department,
    onSelectDepartment,
}) => {
    const { data: deptProductsData, isLoading } = useGetBestSellingDepartmentProductsQuery({
        departmentId: department._id,
        limit: 8,
    });

    const products = deptProductsData?.data || [];

    if (!isLoading && products.length === 0) {
        return null;
    }

    return (
        <section className="bg-white border border-slate-200/80 rounded-md p-4 sm:p-5 mb-6 shadow-xs w-full max-w-[1800px] mx-auto">
            {/* Section Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-baseline gap-2.5">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        Best Sellers in {department.name}
                    </h2>
                    <button
                        type="button"
                        onClick={() => onSelectDepartment(department)}
                        className="text-xs sm:text-[13px] font-medium text-[#007185] hover:text-[#c7511f] hover:underline cursor-pointer"
                    >
                        See More
                    </button>
                </div>
            </div>

            {/* Carousel Container */}
            {isLoading ? (
                <div className="relative px-10">
                    <Carousel opts={{ align: "start", loop: true }} className="w-full">
                        <CarouselContent className="-ml-4">
                            {Array.from({ length: 8 }).map((_, index) => (
                                <CarouselItem
                                    key={index}
                                    className="pl-4 basis-1/2 sm:basis-1/3 lg:basis-1/4 xl:basis-1/5"
                                >
                                    <div className="card w-full h-full bg-white shadow-sm border border-slate-100 animate-pulse">
                                        <div className="relative aspect-square bg-slate-100">
                                            <div className="absolute left-0 top-0 h-6 w-10 rounded-br-md bg-slate-200" />
                                            <div className="absolute right-3 top-3 h-8 w-8 rounded-full bg-slate-200" />
                                        </div>
                                        <div className="card-body gap-2 p-4">
                                            <div className="h-4 w-3/4 rounded bg-slate-200" />
                                            <div className="h-4 w-full rounded bg-slate-100" />
                                            <div className="h-4 w-2/3 rounded bg-slate-100" />
                                            <div className="h-4 w-1/2 rounded bg-slate-200" />
                                            <div className="h-6 w-2/5 rounded bg-slate-200" />
                                            <div className="h-4 w-3/4 rounded bg-slate-100" />
                                            <div className="h-4 w-2/3 rounded bg-slate-100" />
                                        </div>
                                        <div className="card-actions p-4 pt-0 mt-auto">
                                            <div className="h-8 w-full rounded-lg bg-amber-100" />
                                        </div>
                                    </div>
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                        <CarouselPrevious className="-left-2" />
                        <CarouselNext className="-right-2" />
                    </Carousel>
                </div>
            ) : (
                <div className="relative px-10">
                    <Carousel
                        opts={{ align: "start", loop: true }}
                        className="w-full"
                    >
                        <CarouselContent className="-ml-4">
                            {products.map((item, index) => (
                                <CarouselItem
                                    key={item._id || item.variantId || index}
                                    className="pl-4 basis-1/2 sm:basis-1/3 lg:basis-1/4 xl:basis-1/5"
                                >
                                    <AZProductCard product={item} rank={index + 1} />
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                        <CarouselPrevious className="-left-2" />
                        <CarouselNext className="-right-2" />
                    </Carousel>
                </div>
            )}
        </section>
    );
};

export default DepartmentBestSellersRow;
