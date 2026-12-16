'use client';

import { useMemo, useState } from "react";
import { useDebounce } from "@/components/shared/Debaounce";
import { extractFraudUserField } from "@/components/shared/FraudAlertsList";
import { useAllFraudAlertsQuery } from "@/redux/features/fraud/fraudApi";
import { TFraud } from "@/types/fraud";
import FraudsFilter, { FraudsFilterState } from "./FraudsFilter";
import FraudsStats from "./FraudsStats";
import FraudsTable from "./FraudsTable";

const LIMIT = 10;

const FraudsData = () => {
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState<FraudsFilterState>({
        search: "",
        status: "",
        sort: "",
    });

    const debouncedSearch = useDebounce(filters.search || "", 500);

    const {
        data: alertsData,
        isLoading,
        isError,
        error,
        refetch,
        isFetching,
    } = useAllFraudAlertsQuery({
        search: debouncedSearch,
        sort: filters.sort || "-createdAt",
        page: String(page),
        limit: String(LIMIT),
        status: filters.status || undefined,
    });

    const rawAlerts = useMemo(
        () => (alertsData?.data as TFraud[]) || [],
        [alertsData?.data]
    );
    const meta = alertsData?.meta;

    const filteredAlerts = useMemo(() => {
        let result = [...rawAlerts];

        const term = (filters.search || "").trim().toLowerCase();
        if (term) {
            result = result.filter((alert) => {
                const status = (alert.status || "").toLowerCase();
                const notes = (alert.notes || "").toLowerCase();
                const reasons = (alert.reasons || []).join(" ").toLowerCase();
                const userName = extractFraudUserField(alert.user, "name").toLowerCase();
                const userEmail = extractFraudUserField(alert.user, "email").toLowerCase();

                return (
                    status.includes(term) ||
                    notes.includes(term) ||
                    reasons.includes(term) ||
                    userName.includes(term) ||
                    userEmail.includes(term)
                );
            });
        }

        if (filters.status) {
            result = result.filter((alert) => alert.status === filters.status);
        }

        if (filters.sort === "createdAt") {
            result.sort(
                (a, b) =>
                    new Date(a.createdAt || 0).getTime() -
                    new Date(b.createdAt || 0).getTime()
            );
        } else if (filters.sort === "-score") {
            result.sort((a, b) => (b.score || 0) - (a.score || 0));
        } else if (filters.sort === "score") {
            result.sort((a, b) => (a.score || 0) - (b.score || 0));
        } else if (filters.sort === "status") {
            result.sort((a, b) => (a.status || "").localeCompare(b.status || ""));
        } else {
            result.sort(
                (a, b) =>
                    new Date(b.createdAt || 0).getTime() -
                    new Date(a.createdAt || 0).getTime()
            );
        }

        return result;
    }, [rawAlerts, filters.search, filters.status, filters.sort]);

    const handleFilterChange = (newFilters: Partial<FraudsFilterState>) => {
        setFilters((prev) => ({ ...prev, ...newFilters }));
        setPage(1);
    };

    const handleResetFilters = () => {
        setFilters({
            search: "",
            status: "",
            sort: "",
        });
        setPage(1);
    };

    return (
        <div className="space-y-6">
            <FraudsStats alerts={rawAlerts} isLoading={isLoading} meta={meta} />

            <FraudsFilter
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleResetFilters}
            />

            <FraudsTable
                alerts={filteredAlerts}
                meta={meta}
                isLoading={isLoading}
                isError={isError}
                error={error}
                refetch={refetch}
                isFetching={isFetching}
                page={page}
                limit={LIMIT}
                onPageChange={setPage}
            />
        </div>
    );
};

export default FraudsData;
