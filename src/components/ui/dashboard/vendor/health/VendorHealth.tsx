"use client";

import React, { Suspense, useState } from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";
import HealthActionTips from "./HealthActionTips";
import HealthViolationsList from "./HealthViolationsList";
import HealthBuyBoxEligibility from "./HealthBuyBoxEligibility";
import VendorHealthMetricsGrid from "./VendorHealthMetricsGrid";
import VendorHealthScoreCard from "./VendorHealthScoreCard";
import HealthHeader from "./VendorHealthHeader";
import VendorHealthBread from "./VendorHealthBread";
import { useGetMyHealthQuery, useGetMyViolationsQuery } from "@/redux/features/health/healthApi";
import VendorHealthSkeleton from "@/components/shared/skeleton/VendorHealthSkeleton";


const VendorHealth = () => {
    const {
        data: healthResponse,
        isLoading: isHealthLoading,
        isFetching: isHealthFetching,
        error: healthError,
        refetch: refetchHealth,
    } = useGetMyHealthQuery();

    const {
        data: violationsResponse,
        isLoading: isViolationsLoading,
        isFetching: isViolationsFetching,
        isError: isViolationsError,
        error: violationsError,
        refetch: refetchViolations,
    } = useGetMyViolationsQuery();

    const [isManualRefreshing, setIsManualRefreshing] = useState(false);

    const healthData = healthResponse?.data;
    const violationsData = violationsResponse?.data || [];

    const handleRefresh = async () => {
        setIsManualRefreshing(true);
        await Promise.all([refetchHealth(), refetchViolations()]);
        setTimeout(() => {
            setIsManualRefreshing(false);
        }, 600);
    };

    const isRefreshing = isHealthFetching || isViolationsFetching || isManualRefreshing;

    return (
        <div className="space-y-6 w-full pb-10 text-slate-100">
            {/* 1. Breadcrumbs */}
            <VendorHealthBread />

            {/* 2. Hero Header with Live Status & Refresh */}
            <HealthHeader
                status={healthData?.status}
                calculatedAt={healthData?.calculatedAt}
                isFetching={isRefreshing}
                onRefresh={handleRefresh}
            />

            {/* Loading Skeleton */}
            {isHealthLoading ? (
                <VendorHealthSkeleton />
            ) : healthError ? (
                /* Error fallback banner */
                <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 text-rose-300">
                        <ShieldAlert className="w-6 h-6 shrink-0" />
                        <div>
                            <h4 className="font-bold text-sm">Unable to load account health data</h4>
                            <p className="text-xs text-rose-300/80">
                                Please check your network connection or verify you are authenticated as a registered vendor.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleRefresh}
                        className="btn btn-sm bg-rose-500 hover:bg-rose-600 text-white border-0 rounded-xl"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                    </button>
                </div>
            ) : (
                <Suspense fallback={<VendorHealthSkeleton />}>
                    {/* 3. Central Account Health Score Gauge & Standing Tier */}
                    <VendorHealthScoreCard
                        score={healthData?.score}
                        status={healthData?.status}
                    />

                    {/* 4. The 4 Core SLA Marketplace Metrics */}
                    <VendorHealthMetricsGrid
                        orderDefectRate={healthData?.orderDefectRate}
                        lateShipmentRate={healthData?.lateShipmentRate}
                        cancellationRate={healthData?.cancellationRate}
                        validTrackingRate={healthData?.validTrackingRate}
                    />

                    {/* 5. Buy Box Readiness & Qualification Checklist */}
                    <HealthBuyBoxEligibility health={healthData} />

                    {/* 6. Active Policy Violations & Warning Strikes */}
                    <HealthViolationsList
                        violations={violationsData}
                        isLoading={isViolationsLoading}
                        isFetching={isViolationsFetching}
                        isError={isViolationsError}
                        errorMessage={
                            (violationsError as { data?: { message?: string }; message?: string })
                                ?.data?.message ||
                            (violationsError as { message?: string })?.message ||
                            "Unable to load your store SLA violations."
                        }
                        onRetry={refetchViolations}
                        audience="vendor"
                    />

                    {/* 7. Actionable SLA Protection Advice */}
                    <HealthActionTips />
                </Suspense>
            )}
        </div>
    );
};

export default VendorHealth;
