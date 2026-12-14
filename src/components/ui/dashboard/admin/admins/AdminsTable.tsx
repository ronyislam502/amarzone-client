'use client';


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
    Plus,
    RefreshCw,
    Shield,
    ShieldAlert,
    Trash2,
    User,
    UserCheck,
} from "lucide-react";
import Image from "next/image";
import CreateAdmin from "./CreateAdmin";
import { useState } from "react";
import { TAdmin } from "@/types/admin";
import { TUser } from "@/types/user";
import { TMeta } from "@/types/global";
import { TColumn } from "@/types/table";
import AZTable from "@/components/shared/AZTable";
import AZModal from "@/components/shared/AZModal";
import { useSingleAdminQuery } from "@/redux/features/admin/adminApi";

const formatAdminDate = (value?: string, includeTime = false): string => {
    if (!value) return "N/A";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "N/A";
    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    });
};

export interface AdminsTableProps {
    admins?: TAdmin[];
    meta?: TMeta;
    isLoading?: boolean;
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
    isFetching?: boolean;
    page?: number;
    limit?: number;
    onPageChange?: (page: number) => void;
    onViewAdmin?: (admin: TAdmin) => void;
    onEditAdmin?: (admin: TAdmin) => void;
    onDeleteAdmin?: (adminId: string, adminName: string) => void;
}

const AdminsTable = ({
    admins = [],
    meta,
    isLoading = false,
    isError = false,
    error,
    refetch,
    isFetching = false,
    page = 1,
    limit = 10,
    onPageChange,
    onViewAdmin,
    onEditAdmin,
    onDeleteAdmin,
}: AdminsTableProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedAdmin, setSelectedAdmin] = useState<TAdmin | null>(null);
    const [editingAdmin, setEditingAdmin] = useState<TAdmin | null>(null);

    const {
        data: singleAdminRes,
        isLoading: isSingleAdminLoading,
        isFetching: isSingleAdminFetching,
        isError: isSingleAdminError,
        error: singleAdminError,
        refetch: refetchSingleAdmin,
    } = useSingleAdminQuery(selectedAdmin?._id || "", {
        skip: !selectedAdmin?._id,
    });

    const detailAdmin =
        (singleAdminRes?.data as TAdmin | undefined) || selectedAdmin;

    const handleView = (admin: TAdmin) => {
        if (onViewAdmin) {
            onViewAdmin(admin);
        } else {
            setSelectedAdmin(admin);
        }
    };

    const columns: TColumn<TAdmin>[] = [
        {
            header: "Admin Profile",
            accessor: (admin) => {
                const role =
                    typeof admin.user === "object" ? admin.user?.role : undefined;
                const isSuper = role === "super_admin" || role === "SUPER_ADMIN";

                return (
                    <div className="flex items-center gap-3 max-w-sm">
                        <div className="w-12 h-12 rounded-xl bg-slate-900/80 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden relative shadow-sm">
                            {admin.avatar ? (
                                <Image
                                    src={admin.avatar}
                                    alt={admin.name || "Admin"}
                                    width={48}
                                    height={48}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full bg-amber-400/10 text-amber-400 flex items-center justify-center font-bold text-sm">
                                    {admin.name?.charAt(0)?.toUpperCase() || "A"}
                                </div>
                            )}
                        </div>
                        <div className="space-y-0.5">
                            <button
                                type="button"
                                onClick={() => handleView(admin)}
                                className="font-extrabold text-lg text-white hover:text-amber-400 transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                            >
                                <span>{admin.name}</span>
                                {isSuper && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[9px] font-black uppercase tracking-wider">
                                        Super
                                    </span>
                                )}
                            </button>
                            <div className="text-[12px] text-slate-400 flex items-center gap-1">
                                <Mail className="w-3 h-3 text-amber-400/80 shrink-0" />
                                <span className="truncate max-w-[150px]">{admin.email}</span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Authorization & Role",
            accessor: (admin) => {
                const roleStr =
                    typeof admin.user === "object"
                        ? admin.user?.role || "ADMIN"
                        : "ADMIN";
                const isSuper =
                    roleStr === "super_admin" || roleStr === "SUPER_ADMIN";

                return (
                    <div className="flex items-center gap-2">
                        <div
                            className={`p-1.5 rounded-lg border shadow-sm ${isSuper
                                ? "bg-amber-400/10 border-amber-400/20 text-amber-400"
                                : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                                }`}
                        >
                            {isSuper ? (
                                <ShieldAlert className="w-4 h-4" />
                            ) : (
                                <Shield className="w-4 h-4" />
                            )}
                        </div>
                        <div>
                            <div className="text-md font-bold text-white">
                                {isSuper ? "Super Administrator" : "Platform Admin"}
                            </div>
                            <div className="text-[10px] text-slate-400">
                                {isSuper ? "Full Root Privileges" : "Standard Operations"}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Phone Contact",
            accessor: (admin) => (
                <div className="text-[11px] text-slate-300 flex items-center gap-1.5 font-medium">
                    <Phone className="w-3.5 h-3.5 text-amber-400/70 shrink-0" />
                    <span>{admin.phone || "No phone linked"}</span>
                </div>
            ),
        },
        {
            header: "Security Status",
            accessor: (admin) => {
                const isSuspended = admin.isDeleted;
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
                                Active Staff
                            </>
                        ) : (
                            <>
                                <AlertTriangle className="w-3 h-3" />
                                Revoked / Off
                            </>
                        )}
                    </span>
                );
            },
        },
        {
            header: "Onboarded Date",
            accessor: (admin) => {
                const dateStr = admin.createdAt
                    ? new Date(admin.createdAt).toLocaleDateString("en-US", {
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
            accessor: (admin) => (
                <div className="flex items-center gap-2">
                    {/* Quick View Details */}
                    <button
                        type="button"
                        onClick={() => handleView(admin)}
                        title="View Details"
                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer"
                    >
                        <Eye className="w-3.5 h-3.5" />
                    </button>

                    {/* Quick Edit Admin */}
                    <button
                        onClick={() => {
                            if (onEditAdmin) {
                                onEditAdmin(admin);
                            } else {
                                setEditingAdmin(admin);
                            }
                        }}
                        title="Edit Administrator"
                        className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer"
                    >
                        <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Suspend / Delete Admin */}
                    <button
                        onClick={() => onDeleteAdmin?.(admin._id, admin.name)}
                        title="Revoke Privileges"
                        className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 hover:border-rose-400/50 hover:bg-rose-500/20 text-rose-400 transition-all duration-200 cursor-pointer"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    const totalCount = meta?.total ?? admins.length;

    return (
        <div>
            <AZTable
                title="Administrator Roster"
                subtitle="Platform security operators, system maintainers, and super administrators."
                badgeText={totalCount}
                icon={<UserCheck className="w-5 h-5 text-amber-400" />}
                data={admins}
                columns={columns}
                keyExtractor={(admin: TAdmin) => admin._id}
                isLoading={isLoading}
                isError={isError}
                errorMessage={(error as any)?.data?.message || "Failed to load administrator records."}
                onRetry={refetch}
                onRefresh={refetch}
                isRefreshing={isFetching}
                searchPlaceholder="Search admins by name, email, phone..."
                emptyTitle="No Administrators Found"
                emptyMessage="No administrative accounts match your active filters or search query."
                emptyIcon={<UserCheck className="w-6 h-6 text-amber-400" />}
                headerActions={
                    <button
                        type="button"
                        onClick={() => setIsOpen(true)}
                        className="btn btn-sm bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black border-none shadow-md shadow-amber-400/20 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Add Admin</span>
                    </button>
                }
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
            <CreateAdmin
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                refetch={refetch}
            />

            {/* Single Admin Profile Details Modal (powered by GET /admins/admin/:id) */}
            <AZModal
                isOpen={Boolean(selectedAdmin)}
                onClose={() => setSelectedAdmin(null)}
                title={
                    <div className="flex flex-wrap items-center gap-2">
                        <span>Administrator Details</span>
                        {detailAdmin && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase tracking-wider font-mono">
                                #{detailAdmin._id.slice(-6).toUpperCase()}
                            </span>
                        )}
                        {(isSingleAdminLoading || isSingleAdminFetching) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Syncing live data...
                            </span>
                        )}
                    </div>
                }
                description={
                    detailAdmin
                        ? `Administrator ID: ${detailAdmin._id}`
                        : "Detailed staff account & authorization record"
                }
                icon={<UserCheck className="w-5 h-5 text-amber-400" />}
                size="lg"
            >
                {detailAdmin && (() => {
                    const userObj =
                        typeof detailAdmin.user === "object" && detailAdmin.user !== null
                            ? (detailAdmin.user as Partial<TUser>)
                            : null;
                    const roleStr = userObj?.role || "ADMIN";
                    const isSuper =
                        roleStr.toLowerCase() === "super_admin" ||
                        roleStr.toLowerCase() === "superadmin";
                    const userStatus = (userObj?.status || "ACTIVE").toUpperCase();
                    const isInactive =
                        Boolean(detailAdmin.isDeleted) ||
                        Boolean(userObj?.isDeleted) ||
                        userStatus === "BLOCKED" ||
                        userStatus === "SUSPENDED";
                    const addr = detailAdmin.address;
                    const formattedAddress = addr
                        ? [addr.street, addr.state, addr.postalCode, addr.country]
                              .filter(Boolean)
                              .join(", ")
                        : "";
                    const singleErrMessage =
                        (singleAdminError as { data?: { message?: string }; message?: string })
                            ?.data?.message ||
                        (singleAdminError as { message?: string })?.message ||
                        "Failed to fetch latest administrator details.";

                    return (
                        <div className="space-y-4 pt-1 text-xs">
                            {isSingleAdminError && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 flex items-center justify-between gap-2">
                                    <span>{singleErrMessage}</span>
                                    <button
                                        type="button"
                                        onClick={() => refetchSingleAdmin()}
                                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 font-bold text-[11px] cursor-pointer"
                                    >
                                        Retry
                                    </button>
                                </div>
                            )}

                            {/* Identity & Status Hero */}
                            <div className="p-4 rounded-2xl bg-[#100722] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
                                        {detailAdmin.avatar ? (
                                            <Image
                                                src={detailAdmin.avatar}
                                                alt={detailAdmin.name || "Admin"}
                                                width={56}
                                                height={56}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <span className="text-lg font-black text-amber-400">
                                                {detailAdmin.name?.charAt(0)?.toUpperCase() || "A"}
                                            </span>
                                        )}
                                    </div>
                                    <div className="min-w-0 space-y-1">
                                        <div className="text-base font-black text-white flex flex-wrap items-center gap-2">
                                            <span className="truncate">{detailAdmin.name}</span>
                                            <span
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                                                    isSuper
                                                        ? "bg-amber-400/15 border-amber-400/30 text-amber-300"
                                                        : "bg-blue-500/15 border-blue-500/30 text-blue-300"
                                                }`}
                                            >
                                                {roleStr}
                                            </span>
                                        </div>
                                        <p className="text-slate-400 flex items-center gap-1.5 truncate">
                                            <Mail className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                                            <span className="truncate">{detailAdmin.email}</span>
                                        </p>
                                    </div>
                                </div>

                                <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                                        !isInactive
                                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                                            : "bg-rose-500/10 text-rose-400 border-rose-500/25"
                                    }`}
                                >
                                    {!isInactive ? (
                                        <>
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            {userStatus}
                                        </>
                                    ) : (
                                        <>
                                            <AlertTriangle className="w-3.5 h-3.5" />
                                            {detailAdmin.isDeleted ? "REVOKED" : userStatus}
                                        </>
                                    )}
                                </span>
                            </div>

                            {/* Contact & Linked Account Details Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {/* Contact & Location Card */}
                                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2.5">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                                        <Phone className="w-3.5 h-3.5" />
                                        Contact & Address
                                    </span>
                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-[11px] text-slate-400 block">
                                                Phone Number:
                                            </span>
                                            <span className="font-bold text-slate-200">
                                                {detailAdmin.phone || "No phone linked"}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                                <MapPin className="w-3 h-3 text-slate-500" />
                                                Address:
                                            </span>
                                            <span className="text-slate-200 font-medium">
                                                {formattedAddress || "No address provided"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Linked Auth Account & Timestamps */}
                                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2.5">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                                        <User className="w-3.5 h-3.5" />
                                        Account & Timestamps
                                    </span>
                                    <div className="space-y-2">
                                        <div>
                                            <span className="text-[11px] text-slate-400 block">
                                                Linked User ID:
                                            </span>
                                            <span className="font-mono text-[11px] text-slate-200">
                                                {userObj?._id ||
                                                    (typeof detailAdmin.user === "string"
                                                        ? detailAdmin.user
                                                        : "N/A")}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                                    <Calendar className="w-3 h-3 text-slate-500" />
                                                    Onboarded:
                                                </span>
                                                <span className="text-slate-200 font-medium">
                                                    {formatAdminDate(detailAdmin.createdAt, true)}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] text-slate-400 block">
                                                    Last Updated:
                                                </span>
                                                <span className="text-slate-200 font-medium">
                                                    {formatAdminDate(detailAdmin.updatedAt, true)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                                <button
                                    type="button"
                                    onClick={() => refetchSingleAdmin()}
                                    disabled={isSingleAdminFetching}
                                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-amber-300 hover:text-slate-950 bg-amber-400/10 hover:bg-amber-400 border border-amber-400/25 transition-all cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                                >
                                    <RefreshCw
                                        className={`w-3.5 h-3.5 ${
                                            isSingleAdminFetching ? "animate-spin" : ""
                                        }`}
                                    />
                                    <span>Refresh</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedAdmin(null)}
                                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    );
                })()}
            </AZModal>
        </div>
    );
};

export default AdminsTable;