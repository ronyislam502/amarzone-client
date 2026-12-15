'use client';

import { useState } from "react";
import {
    AlertTriangle,
    Calendar,
    CheckCircle2,
    Eye,
    Package,
    Scale,
    ShieldAlert,
    Store,
    User,
} from "lucide-react";
import { TDispute, TDisputeAudience } from "@/types/dispute";
import { TMeta } from "@/types/global";
import { TColumn } from "@/types/table";
import AZTable from "@/components/shared/AZTable";
import DisputeResolveModal from "./DisputeResolveModal";

export interface DisputeTableProps {
    disputes?: TDispute[];
    meta?: TMeta;
    isLoading?: boolean;
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
    isFetching?: boolean;
    page?: number;
    limit?: number;
    onPageChange?: (page: number) => void;
    onViewDispute?: (dispute: TDispute) => void;
    audience?: TDisputeAudience;
}

const getEntityField = (
    entity: unknown,
    field: "name" | "email" | "_id" | "orderNo",
    fallback = ""
): string => {
    if (typeof entity === "object" && entity !== null && field in entity) {
        return String((entity as Record<string, unknown>)[field] || fallback);
    }
    return fallback;
};

const DisputeTable = ({
    disputes = [],
    meta,
    isLoading = false,
    isError = false,
    error,
    refetch,
    isFetching = false,
    page = 1,
    limit = 10,
    onPageChange,
    onViewDispute,
    audience = "admin",
}: DisputeTableProps) => {
    const [selectedDispute, setSelectedDispute] = useState<TDispute | null>(null);
    const isAdmin = audience === "admin";

    const activeDispute = selectedDispute
        ? disputes.find((d) => d._id === selectedDispute._id) ?? selectedDispute
        : null;

    const handleView = (dispute: TDispute) => {
        if (onViewDispute) {
            onViewDispute(dispute);
        } else {
            setSelectedDispute(dispute);
        }
    };

    const columns: TColumn<TDispute>[] = [
        {
            header: "Dispute Case & Reason",
            accessor: (dispute) => {
                const orderId =
                    getEntityField(dispute.order, "_id") ||
                    String(dispute.order || "");
                const orderNo =
                    getEntityField(dispute.order, "orderNo") ||
                    `#ORD-${orderId.slice(-6).toUpperCase()}`;

                return (
                    <div className="flex items-center gap-3 max-w-sm">
                        <div className="w-12 h-12 rounded-xl bg-slate-900/80 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden relative shadow-sm">
                            <ShieldAlert className="w-6 h-6 text-error" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                            <div className="font-extrabold text-sm text-white truncate flex items-center gap-1.5">
                                <span className="truncate">{dispute.reason}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono">
                                <Package className="w-3 h-3 text-error shrink-0" />
                                <span>{orderNo}</span>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-500">Case #{dispute._id.slice(-6).toUpperCase()}</span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Claimant (Customer)",
            accessor: (dispute) => {
                const email = getEntityField(dispute.customer, "email");
                const name = getEntityField(dispute.customer, "name", email || "Customer");

                return (
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-info/10 border border-info/20 flex items-center justify-center shrink-0 text-info">
                            <User className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{name}</p>
                            {email && (
                                <p className="text-[10px] text-slate-400 truncate">{email}</p>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Respondent (Vendor)",
            accessor: (dispute) => {
                const email = getEntityField(dispute.vendor, "email");
                const name = getEntityField(dispute.vendor, "name", email || "Vendor Store");

                return (
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-warning/10 border border-warning/20 flex items-center justify-center shrink-0 text-warning">
                            <Store className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{name}</p>
                            <span className="text-[10px] text-slate-500">Merchant</span>
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Case Status",
            accessor: (dispute) => {
                const status = dispute.status;
                let badgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                let statusLabel = "Open Case";
                let Icon = AlertTriangle;

                if (status === "UNDER_REVIEW") {
                    badgeClass = "bg-sky-500/10 text-sky-400 border-sky-500/20";
                    statusLabel = "Under Review";
                    Icon = Scale;
                } else if (status === "RESOLVED") {
                    badgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                    statusLabel = "Resolved";
                    Icon = CheckCircle2;
                } else if (status === "REJECTED") {
                    badgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/20";
                    statusLabel = "Rejected";
                    Icon = AlertTriangle;
                }

                return (
                    <div className="flex flex-col items-start gap-1">
                        <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-sm ${badgeClass}`}
                        >
                            <Icon className="w-3 h-3" />
                            <span>{statusLabel}</span>
                        </span>
                        {dispute.decision && (
                            <span className="text-[10px] font-mono text-slate-400">
                                Ruling: {dispute.decision}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            header: "Filed Date",
            accessor: (dispute) => {
                const dateStr = dispute.createdAt
                    ? new Date(dispute.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                    })
                    : "Recent";

                return (
                    <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-slate-500 shrink-0" />
                        <span>{dateStr}</span>
                    </div>
                );
            },
        },
        {
            header: "Actions",
            accessor: (dispute) => (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => handleView(dispute)}
                        title={isAdmin ? "Mediate Dispute" : "View Dispute Details"}
                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-error/40 hover:bg-error/10 text-slate-300 hover:text-error transition-all duration-200 cursor-pointer flex items-center gap-1 text-xs font-bold"
                    >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                            {isAdmin ? "Mediate" : "View"}
                        </span>
                    </button>
                </div>
            ),
        },
    ];

    const totalCount = meta?.total ?? disputes.length;
    const errorObj = error as { data?: { message?: string }; message?: string } | undefined;

    return (
        <div>
            <AZTable
                title={
                    isAdmin
                        ? "Active Disputes"
                        : audience === "customer"
                        ? "My Submitted Disputes"
                        : "Store Disputes"
                }
                subtitle={
                    isAdmin
                        ? "Live order dispute escrow claims & arbitration tracking."
                        : audience === "customer"
                        ? "Your filed order disputes, supporting evidence, and admin rulings."
                        : "Customer disputes filed against your delivered orders."
                }
                badgeText={totalCount}
                icon={<ShieldAlert className="w-5 h-5 text-error" />}
                data={disputes}
                columns={columns}
                keyExtractor={(dispute: TDispute) => dispute._id}
                isLoading={isLoading}
                isError={isError}
                errorMessage={
                    errorObj?.data?.message ||
                    errorObj?.message ||
                    "Failed to load dispute records."
                }
                onRetry={refetch}
                onRefresh={refetch}
                isRefreshing={isFetching}
                searchPlaceholder="Search disputes by reason, customer, vendor or order..."
                emptyTitle="No Disputes Found"
                emptyMessage={
                    isAdmin
                        ? "All customer and vendor orders are settled without active mediation."
                        : audience === "customer"
                        ? "You have not filed any order disputes yet."
                        : "No customer disputes have been filed against your store."
                }
                emptyIcon={<ShieldAlert className="w-6 h-6 text-error" />}
                pagination={
                    onPageChange && meta && meta.total > 0
                        ? {
                            page,
                            limit,
                            total: meta.total,
                            onPageChange,
                        }
                        : undefined
                }
            />

            {/* Reusable Dispute Details / Mediation Modal */}
            <DisputeResolveModal
                isOpen={Boolean(activeDispute)}
                dispute={activeDispute}
                onClose={() => setSelectedDispute(null)}
                refetch={refetch}
                audience={audience}
            />
        </div>
    );
};

export default DisputeTable;
