'use client';

import { useMemo, useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import DisputeStats from "./DisputeStats";
import DisputeFilter, { DisputeFilterState } from "./DisputeFilter";
import DisputeTable from "./DisputeTable";
import {
    useAllDisputesQuery,
    useMyDisputesQuery,
} from "@/redux/features/dispute/disputeApi";
import { useDebounce } from "@/components/shared/Debaounce";
import CreateDisputeModal from "@/components/shared/CreateDisputeModal";
import { TDispute, TDisputeAudience } from "@/types/dispute";

const LIMIT = 10;

const getEntityText = (entity: unknown): string => {
    if (typeof entity === "object" && entity !== null) {
        const typed = entity as { name?: string; email?: string; _id?: string; orderNo?: string };
        return typed.name || typed.email || typed.orderNo || typed._id || "";
    }
    return String(entity || "");
};

const DisputeData = ({ audience = "admin" }: { audience?: TDisputeAudience }) => {
    const isAdmin = audience === "admin";
    const isCustomer = audience === "customer";

    const [page, setPage] = useState(1);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [filters, setFilters] = useState<DisputeFilterState>({
        search: "",
        status: "",
        sort: "",
    });

    const debouncedSearch = useDebounce(
        filters.search || "",
        500
    );

    const queryParams = {
        search: debouncedSearch,
        sort: filters.sort,
        page: String(page),
        limit: String(LIMIT),
        status: filters.status || undefined,
    };

    const adminQuery = useAllDisputesQuery(queryParams, { skip: !isAdmin });
    const userQuery = useMyDisputesQuery(queryParams, { skip: isAdmin });

    const {
        data: disputesData,
        isLoading,
        isError,
        error,
        refetch,
        isFetching,
    } = isAdmin ? adminQuery : userQuery;

    const rawDisputes = useMemo(
        () => (disputesData?.data as TDispute[]) || [],
        [disputesData?.data]
    );
    const meta = disputesData?.meta;

    // Client-side fallback filtering/sorting
    const filteredDisputes = useMemo(() => {
        let result = [...rawDisputes];

        const term = (filters.search || "").trim().toLowerCase();
        if (term) {
            result = result.filter((dispute) => {
                const reason = (dispute.reason || "").toLowerCase();
                const details = (dispute.details || "").toLowerCase();
                const orderRef = getEntityText(dispute.order).toLowerCase();
                const customerName = getEntityText(dispute.customer).toLowerCase();
                const vendorName = getEntityText(dispute.vendor).toLowerCase();

                return (
                    reason.includes(term) ||
                    details.includes(term) ||
                    orderRef.includes(term) ||
                    customerName.includes(term) ||
                    vendorName.includes(term)
                );
            });
        }

        if (filters.status) {
            result = result.filter((dispute) => dispute.status === filters.status);
        }

        if (filters.sort === "oldest") {
            result.sort(
                (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
            );
        } else if (filters.sort === "status") {
            result.sort((a, b) => (a.status || "").localeCompare(b.status || ""));
        } else {
            result.sort(
                (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
            );
        }

        return result;
    }, [rawDisputes, filters.search, filters.status, filters.sort]);

    const handleFilterChange = (newFilters: Partial<DisputeFilterState>) => {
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
            {isCustomer && (
                <div className="p-4 rounded-2xl bg-[#170d2f] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs">
                        <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                            <ShieldAlert className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="font-extrabold text-white text-sm">
                                Need to report a delivered order issue?
                            </p>
                            <p className="text-slate-400 text-xs">
                                Select a delivered order from your purchase history to submit an escrow claim.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-600 hover:from-rose-400 hover:to-orange-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg shadow-rose-500/20 transition-all cursor-pointer shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Open New Dispute</span>
                    </button>
                </div>
            )}

            {/* Stats Overview */}
            <DisputeStats
                disputes={rawDisputes}
                isLoading={isLoading}
                meta={meta}
                audience={audience}
            />

            {/* Filter and Search Bar */}
            <DisputeFilter
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleResetFilters}
            />

            {/* Disputes Table */}
            <DisputeTable
                disputes={filteredDisputes}
                meta={meta}
                isLoading={isLoading}
                isError={isError}
                error={error}
                refetch={refetch}
                isFetching={isFetching}
                page={page}
                limit={LIMIT}
                onPageChange={setPage}
                audience={audience}
            />

            {isCustomer && (
                <CreateDisputeModal
                    isOpen={isCreateModalOpen}
                    onClose={() => setIsCreateModalOpen(false)}
                    existingDisputes={rawDisputes}
                    onSuccess={refetch}
                />
            )}
        </div>
    );
};

export default DisputeData;
