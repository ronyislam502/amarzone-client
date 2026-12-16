"use client";

import { Filter, RotateCcw } from "lucide-react";
import AZInput from "@/components/shared/form/AZInput";
import AZSelect, { TAZSelectOption } from "@/components/shared/form/AZSelect";
import { FRAUD_STATUS } from "@/types/fraud";

export interface FraudsFilterState {
    search: string;
    status: string;
    sort: string;
}

export interface FraudsFilterProps {
    filters: FraudsFilterState;
    onFilterChange: (newFilters: Partial<FraudsFilterState>) => void;
    onReset: () => void;
}

const statusOptions: TAZSelectOption[] = [
    { value: "", label: "All Statuses" },
    { value: FRAUD_STATUS.PENDING, label: "Pending Review" },
    { value: FRAUD_STATUS.INVESTIGATING, label: "Investigating" },
    { value: FRAUD_STATUS.CONFIRMED, label: "Confirmed Fraud" },
    { value: FRAUD_STATUS.CLEARED, label: "Cleared" },
    { value: FRAUD_STATUS.SAFE, label: "Safe" },
];

const sortOptions: TAZSelectOption[] = [
    { value: "", label: "Default (Newest First)" },
    { value: "createdAt", label: "Creation: Oldest First" },
    { value: "-score", label: "Risk Score: Highest First" },
    { value: "score", label: "Risk Score: Lowest First" },
    { value: "status", label: "Status Order" },
];

const FraudsFilter = ({
    filters,
    onFilterChange,
    onReset,
}: FraudsFilterProps) => {
    const hasActiveFilters =
        Boolean(filters.status) ||
        Boolean(filters.sort) ||
        Boolean(filters.search);

    return (
        <div className="relative overflow-hidden rounded-2xl bg-[#170d2f] border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-rose-400/50 to-transparent pointer-events-none z-10" />
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-orange-600/10 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-400">
                        <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400">
                            <Filter className="w-3.5 h-3.5" />
                        </div>
                        <span>Fraud Risk Filters</span>
                    </div>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={onReset}
                            className="btn btn-ghost btn-xs text-rose-400 gap-1.5 font-bold hover:bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 rounded-xl cursor-pointer transition-all"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset All Filters</span>
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <AZInput
                        name="fraudSearch"
                        label="Search Alerts"
                        placeholder="Search by user, status, reason, or notes..."
                        value={filters.search}
                        onChange={(e) =>
                            onFilterChange({ search: e.target.value })
                        }
                    />

                    <AZSelect
                        name="fraudStatusFilter"
                        label="Alert Status"
                        placeholder="All Statuses"
                        options={statusOptions}
                        value={filters.status}
                        onChange={(e) =>
                            onFilterChange({ status: e.target.value })
                        }
                    />

                    <AZSelect
                        name="fraudSortFilter"
                        label="Sort Order"
                        placeholder="Default (Newest First)"
                        options={sortOptions}
                        value={filters.sort}
                        onChange={(e) =>
                            onFilterChange({ sort: e.target.value })
                        }
                    />
                </div>
            </div>
        </div>
    );
};

export default FraudsFilter;
