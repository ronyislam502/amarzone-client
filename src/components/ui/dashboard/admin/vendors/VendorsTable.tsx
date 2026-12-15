'use client';

import { useState } from "react";
import AZModal from "@/components/shared/AZModal";
import AZTable from "@/components/shared/AZTable";
import HealthViolationsList from "@/components/ui/dashboard/vendor/health/HealthViolationsList";
import { useGetVendorViolationsQuery } from "@/redux/features/health/healthApi";
import { TMeta } from "@/types/global";
import { TColumn } from "@/types/table";
import { TVendor } from "@/types/vendor";
import {
    AlertTriangle,
    Calendar,
    CheckCircle2,
    Edit2,
    Eye,
    Loader2,
    Mail,
    MapPin,
    Phone,
    ShieldAlert,
    Store,
    Trash2,
} from "lucide-react";
import Image from "next/image";

export interface VendorsTableProps {
    vendors?: TVendor[];
    meta?: TMeta;
    isLoading?: boolean;
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
    isFetching?: boolean;
    page?: number;
    limit?: number;
    onPageChange?: (page: number) => void;
    onViewVendor?: (vendor: TVendor) => void;
    onEditVendor?: (vendor: TVendor) => void;
    onDeleteVendor?: (vendorId: string, vendorName: string) => void;
}

const VendorsTable = ({
    vendors = [],
    meta,
    isLoading = false,
    isError = false,
    error,
    refetch,
    isFetching = false,
    page = 1,
    limit = 10,
    onPageChange,
    onViewVendor,
    onEditVendor,
    onDeleteVendor,
}: VendorsTableProps) => {
    const [selectedVendor, setSelectedVendor] = useState<TVendor | null>(null);

    const selectedVendorUserId =
        typeof selectedVendor?.user === "string"
            ? selectedVendor.user
            : selectedVendor?.user?._id || "";

    const {
        data: violationsResponse,
        isLoading: isViolationsLoading,
        isFetching: isViolationsFetching,
        isError: isViolationsError,
        error: violationsError,
        refetch: refetchViolations,
    } = useGetVendorViolationsQuery(selectedVendorUserId, {
        skip: !selectedVendor || !selectedVendorUserId,
    });

    const vendorViolations = violationsResponse?.data || [];

    const handleOpenVendorDetails = (vendor: TVendor) => {
        if (onViewVendor) {
            onViewVendor(vendor);
        } else {
            setSelectedVendor(vendor);
        }
    };

    const columns: TColumn<TVendor>[] = [
        {
            header: "Store & Brand",
            accessor: (vendor) => (
                <div className="flex items-center gap-3 max-w-sm">
                    <div className="w-12 h-12 rounded-xl bg-slate-900/80 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden relative shadow-sm">
                        {vendor.logo ? (
                            <Image
                                src={vendor?.logo}
                                alt={vendor.name || "Vendor"}
                                width={48}
                                height={48}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full bg-amber-400/10 text-amber-400 flex items-center justify-center font-bold text-sm">
                                {vendor.name?.charAt(0)?.toUpperCase() || "V"}
                            </div>
                        )}
                    </div>
                    <div className="space-y-0.5">
                        <div className="font-extrabold text-sm text-white">
                            {vendor.name}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Mail className="w-3 h-3 text-amber-400/80 shrink-0" />
                            <span className="truncate max-w-[150px]">{vendor.email}</span>
                        </div>
                    </div>
                </div>
            ),
        },
        {
            header: "Business Phone",
            accessor: (vendor) => (
                <div className="text-[11px] text-slate-300 flex items-center gap-1.5 font-medium">
                    <Phone className="w-3.5 h-3.5 text-amber-400/70 shrink-0" />
                    <span>{vendor.phone || "No phone provided"}</span>
                </div>
            ),
        },
        {
            header: "Commercial Location",
            accessor: (vendor) => {
                const addr = vendor.address;
                if (!addr || (!addr.state && !addr.country && !addr.street)) {
                    return (
                        <span className="text-[11px] text-slate-500 italic">
                            Address not specified
                        </span>
                    );
                }
                return (
                    <div className="text-[11px] text-slate-300 max-w-[200px] truncate">
                        <div className="flex items-center gap-1 text-slate-200 font-semibold truncate">
                            <MapPin className="w-3 h-3 text-amber-400/80 shrink-0" />
                            <span>
                                {addr.state || ""}
                                {addr.country ? ` (${addr.country})` : ""}
                            </span>
                        </div>
                        {addr.street && (
                            <div className="text-[10px] text-slate-400 truncate pl-4">
                                {addr.street}
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            header: "Merchant Status",
            accessor: (vendor) => {
                const isSuspended = vendor.isDeleted;
                return (
                    <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-sm ${!isSuspended
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            }`}
                    >
                        {!isSuspended ? (
                            <>
                                <CheckCircle2 className="w-3 h-3" />
                                Authorized
                            </>
                        ) : (
                            <>
                                <AlertTriangle className="w-3 h-3" />
                                Suspended
                            </>
                        )}
                    </span>
                );
            },
        },
        {
            header: "Onboarding Date",
            accessor: (vendor) => {
                const dateStr = vendor.createdAt
                    ? new Date(vendor.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                    })
                    : "N/A";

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
            accessor: (vendor) => (
                <div className="flex items-center gap-2">
                    {/* Quick View Details & SLA Violations */}
                    <button
                        type="button"
                        onClick={() => handleOpenVendorDetails(vendor)}
                        title="View Vendor & SLA Violations"
                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer"
                    >
                        <Eye className="w-3.5 h-3.5" />
                    </button>

                    {/* Dedicated SLA Policy Violations */}
                    <button
                        type="button"
                        onClick={() => setSelectedVendor(vendor)}
                        title="View SLA Violations"
                        className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 hover:border-amber-400/50 hover:bg-amber-500/20 text-amber-400 transition-all duration-200 cursor-pointer"
                    >
                        <ShieldAlert className="w-3.5 h-3.5" />
                    </button>

                    {/* Quick Edit Vendor */}
                    <button
                        type="button"
                        onClick={() => onEditVendor?.(vendor)}
                        title="Edit Store Profile"
                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer"
                    >
                        <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Suspend / Delete Vendor */}
                    <button
                        type="button"
                        onClick={() => onDeleteVendor?.(vendor._id, vendor.name)}
                        title="Suspend Merchant"
                        className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 hover:border-rose-400/50 hover:bg-rose-500/20 text-rose-400 transition-all duration-200 cursor-pointer"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    const getErrorMessage = (err: unknown, fallback: string) => {
        const typedErr = err as { data?: { message?: string }; message?: string } | undefined;
        return typedErr?.data?.message || typedErr?.message || fallback;
    };

    const totalCount = meta?.total ?? vendors.length;

    const violationsErrMessage = getErrorMessage(
        violationsError,
        "Failed to load SLA violations for this vendor."
    );

    const selectedVendorAddress = selectedVendor?.address
        ? [
              selectedVendor.address.street,
              selectedVendor.address.state,
              selectedVendor.address.postalCode,
              selectedVendor.address.country,
          ]
              .filter(Boolean)
              .join(", ")
        : "";

    return (
        <>
            <AZTable
                title="Vendors Directory"
                subtitle="Registered merchant storefronts, partner accounts, and vendor governance."
                badgeText={totalCount}
                icon={<Store className="w-5 h-5 text-amber-400" />}
                data={vendors}
                columns={columns}
                keyExtractor={(vendor: TVendor) => vendor._id}
                isLoading={isLoading}
                isError={isError}
                errorMessage={getErrorMessage(error, "Failed to load vendors list.")}
                onRetry={refetch}
                onRefresh={refetch}
                isRefreshing={isFetching}
                searchPlaceholder="Search vendors by store name, email, phone, location..."
                emptyTitle="No Vendors Found"
                emptyMessage="No merchant storefronts match your active filters or search criteria."
                emptyIcon={<Store className="w-6 h-6 text-amber-400" />}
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

            {/* Vendor Details & Live SLA Violations Modal (powered by GET /violations/:vendorId) */}
            <AZModal
                isOpen={Boolean(selectedVendor)}
                onClose={() => setSelectedVendor(null)}
                size="xl"
                icon={<ShieldAlert className="w-5 h-5 text-amber-400" />}
                title={
                    <div className="flex flex-wrap items-center gap-2">
                        <span>{selectedVendor?.name || "Vendor Compliance"}</span>
                        {selectedVendor && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase tracking-wider font-mono">
                                #{selectedVendor._id.slice(-6).toUpperCase()}
                            </span>
                        )}
                        {(isViolationsLoading || isViolationsFetching) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Syncing SLA log...
                            </span>
                        )}
                    </div>
                }
                description={
                    selectedVendor
                        ? `Store ID: ${selectedVendor._id}${selectedVendorUserId ? ` • Account ID: ${selectedVendorUserId}` : ""}`
                        : "Merchant compliance overview"
                }
                footer={
                    <button
                        type="button"
                        onClick={() => setSelectedVendor(null)}
                        className="btn btn-sm bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl"
                    >
                        Close
                    </button>
                }
            >
                {selectedVendor && (
                    <div className="space-y-4 pt-1">
                        {/* Merchant Identity Summary */}
                        <div className="p-4 rounded-2xl bg-[#100722] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
                                    {selectedVendor.logo ? (
                                        <Image
                                            src={selectedVendor.logo}
                                            alt={selectedVendor.name || "Vendor"}
                                            width={48}
                                            height={48}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-base font-black text-amber-400">
                                            {selectedVendor.name?.charAt(0)?.toUpperCase() || "V"}
                                        </span>
                                    )}
                                </div>
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-black text-white truncate">
                                            {selectedVendor.name}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                                                !selectedVendor.isDeleted
                                                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                                    : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                            }`}
                                        >
                                            {!selectedVendor.isDeleted ? "Authorized" : "Suspended"}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                                        <span className="inline-flex items-center gap-1">
                                            <Mail className="w-3 h-3 text-amber-400/80" />
                                            {selectedVendor.email}
                                        </span>
                                        {selectedVendor.phone && (
                                            <span className="inline-flex items-center gap-1">
                                                <Phone className="w-3 h-3 text-amber-400/80" />
                                                {selectedVendor.phone}
                                            </span>
                                        )}
                                    </div>
                                    {selectedVendorAddress && (
                                        <div className="text-[11px] text-slate-400 flex items-center gap-1">
                                            <MapPin className="w-3 h-3 text-amber-400/80 shrink-0" />
                                            <span className="truncate">{selectedVendorAddress}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {!selectedVendorUserId ? (
                            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                                <span>
                                    Vendor user account ID is unavailable for this store record, so SLA violation records cannot be queried.
                                </span>
                            </div>
                        ) : (
                            <HealthViolationsList
                                violations={vendorViolations}
                                isLoading={isViolationsLoading}
                                isFetching={isViolationsFetching}
                                isError={isViolationsError}
                                errorMessage={violationsErrMessage}
                                onRetry={refetchViolations}
                                audience="admin"
                                vendorName={selectedVendor.name}
                                compact
                            />
                        )}
                    </div>
                )}
            </AZModal>
        </>
    );
};

export default VendorsTable;