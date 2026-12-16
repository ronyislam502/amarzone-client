'use client';

import { useState } from "react";
import {
    Calendar,
    Eye,
    History,
    Loader2,
    Mail,
    ShieldAlert,
    SlidersHorizontal,
    User,
} from "lucide-react";
import AZModal from "@/components/shared/AZModal";
import AZTable from "@/components/shared/AZTable";
import FraudAlertsList, {
    extractFraudUserField,
    getFraudStatusMeta,
    getRiskScoreMeta,
} from "@/components/shared/FraudAlertsList";
import { useFraudAlertsByUserQuery } from "@/redux/features/fraud/fraudApi";
import { TFraud } from "@/types/fraud";
import { TMeta } from "@/types/global";
import { TColumn } from "@/types/table";
import FraudStatusModal from "./FraudStatusModal";

export interface FraudsTableProps {
    alerts?: TFraud[];
    meta?: TMeta;
    isLoading?: boolean;
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
    isFetching?: boolean;
    page?: number;
    limit?: number;
    onPageChange?: (page: number) => void;
}

interface FraudHistoryTarget {
    userId: string;
    userName: string;
    userEmail: string;
    userRole: string;
}

const FraudsTable = ({
    alerts = [],
    meta,
    isLoading = false,
    isError = false,
    error,
    refetch,
    isFetching = false,
    page = 1,
    limit = 10,
    onPageChange,
}: FraudsTableProps) => {
    const [reviewingAlert, setReviewingAlert] = useState<TFraud | null>(null);
    const [historyTarget, setHistoryTarget] = useState<FraudHistoryTarget | null>(null);

    const {
        data: userHistoryRes,
        isLoading: isHistoryLoading,
        isFetching: isHistoryFetching,
        isError: isHistoryError,
        error: historyError,
        refetch: refetchHistory,
    } = useFraudAlertsByUserQuery(historyTarget?.userId || "", {
        skip: !historyTarget?.userId,
    });

    const userHistoryAlerts = userHistoryRes?.data || [];

    const activeReviewAlert = reviewingAlert
        ? alerts.find((a) => a._id === reviewingAlert._id) ||
          userHistoryAlerts.find((a) => a._id === reviewingAlert._id) ||
          reviewingAlert
        : null;

    const handleOpenHistory = (alert: TFraud) => {
        const userId = extractFraudUserField(alert.user, "_id");
        if (!userId) return;
        const userEmail = extractFraudUserField(alert.user, "email");
        const userName = extractFraudUserField(
            alert.user,
            "name",
            userEmail || "Account User"
        );
        const userRole = extractFraudUserField(alert.user, "role");
        setHistoryTarget({ userId, userName, userEmail, userRole });
    };

    const columns: TColumn<TFraud>[] = [
        {
            header: "Flagged Account",
            accessor: (alert) => {
                const email = extractFraudUserField(alert.user, "email");
                const name = extractFraudUserField(
                    alert.user,
                    "name",
                    email || "Account User"
                );
                const role = extractFraudUserField(alert.user, "role");

                return (
                    <div className="flex items-center gap-3 max-w-sm">
                        <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0 text-rose-400">
                            <User className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                            <div className="font-extrabold text-sm text-white truncate flex items-center gap-1.5">
                                <span className="truncate">{name}</span>
                                {role && (
                                    <span className="badge badge-xs bg-white/10 border-white/15 text-slate-300 font-bold">
                                        {role}
                                    </span>
                                )}
                            </div>
                            {email && (
                                <div className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                                    <Mail className="w-3 h-3 text-amber-400/80 shrink-0" />
                                    <span className="truncate max-w-[180px]">{email}</span>
                                </div>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Risk Score & Signals",
            accessor: (alert) => {
                const scoreMeta = getRiskScoreMeta(alert.score);
                const topReason =
                    alert.reasons && alert.reasons.length > 0
                        ? alert.reasons[0]
                        : "Automated risk threshold triggered";
                const extraReasonsCount = Math.max((alert.reasons?.length || 0) - 1, 0);

                return (
                    <div className="space-y-1.5 max-w-xs">
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className={`font-mono font-black ${scoreMeta.textClass}`}>
                                {alert.score}/100
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold">
                                {scoreMeta.level}
                            </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                                className={`h-full rounded-full ${scoreMeta.barClass}`}
                                style={{
                                    width: `${Math.min(Math.max(alert.score || 0, 0), 100)}%`,
                                }}
                            />
                        </div>
                        <p className="text-[11px] text-slate-300 truncate">
                            {topReason}
                            {extraReasonsCount > 0 ? ` (+${extraReasonsCount} more)` : ""}
                        </p>
                    </div>
                );
            },
        },
        {
            header: "Alert Status",
            accessor: (alert) => {
                const statusMeta = getFraudStatusMeta(alert.status);
                return (
                    <div className="flex flex-col items-start gap-1">
                        <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-sm ${statusMeta.badgeClass}`}
                        >
                            {statusMeta.icon}
                            <span>{statusMeta.label}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">
                            {alert.isResolved ? "Resolved" : "Requires Monitoring"}
                        </span>
                    </div>
                );
            },
        },
        {
            header: "Moderator & Notes",
            accessor: (alert) => {
                const reviewerName = extractFraudUserField(
                    alert.reviewedBy,
                    "name",
                    extractFraudUserField(alert.reviewedBy, "email")
                );
                return (
                    <div className="text-[11px] text-slate-400 max-w-[190px] space-y-0.5">
                        <p className="text-slate-200 font-semibold truncate">
                            {reviewerName || "Unassigned"}
                        </p>
                        <p className="truncate">
                            {alert.notes || "No review notes yet"}
                        </p>
                    </div>
                );
            },
        },
        {
            header: "Flagged Date",
            accessor: (alert) => {
                const dateStr = alert.createdAt
                    ? new Date(alert.createdAt).toLocaleDateString("en-US", {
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
            accessor: (alert) => {
                const userId = extractFraudUserField(alert.user, "_id");

                return (
                    <div className="flex items-center gap-2">
                        {userId && (
                            <button
                                type="button"
                                onClick={() => handleOpenHistory(alert)}
                                title="View User Fraud History"
                                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer flex items-center gap-1 text-xs font-bold"
                            >
                                <History className="w-3.5 h-3.5" />
                                <span className="hidden xl:inline">History</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => setReviewingAlert(alert)}
                            title="Update Fraud Status"
                            className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 hover:border-rose-400/50 hover:bg-rose-500/20 text-rose-300 transition-all duration-200 cursor-pointer flex items-center gap-1 text-xs font-bold"
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Review</span>
                        </button>
                    </div>
                );
            },
        },
    ];

    const totalCount = meta?.total ?? alerts.length;
    const errorObj = error as { data?: { message?: string }; message?: string } | undefined;
    const historyErrObj = historyError as { data?: { message?: string }; message?: string } | undefined;

    return (
        <>
            <AZTable
                title="Fraud Alerts Roster"
                subtitle="Real-time risk triggers, high-risk accounts, and compliance audit outcomes."
                badgeText={totalCount}
                icon={<ShieldAlert className="w-5 h-5 text-rose-400" />}
                data={alerts}
                columns={columns}
                keyExtractor={(alert: TFraud) => alert._id || `${extractFraudUserField(alert.user, "_id")}-${alert.createdAt || "0"}`}
                isLoading={isLoading}
                isError={isError}
                errorMessage={
                    errorObj?.data?.message ||
                    errorObj?.message ||
                    "Failed to load fraud alert records."
                }
                onRetry={refetch}
                onRefresh={refetch}
                isRefreshing={isFetching}
                searchPlaceholder="Search alerts by user, status, reason, or notes..."
                emptyTitle="No Fraud Alerts Found"
                emptyMessage="No accounts match the selected fraud status or risk search criteria."
                emptyIcon={<ShieldAlert className="w-6 h-6 text-rose-400" />}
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

            {/* Per-User Fraud History Modal (GET /frauds/user/:userId) */}
            <AZModal
                isOpen={Boolean(historyTarget)}
                onClose={() => setHistoryTarget(null)}
                size="xl"
                icon={<Eye className="w-5 h-5 text-amber-400" />}
                title={
                    <div className="flex flex-wrap items-center gap-2">
                        <span>{historyTarget?.userName || "User Fraud History"}</span>
                        {historyTarget?.userRole && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                                {historyTarget.userRole}
                            </span>
                        )}
                        {(isHistoryLoading || isHistoryFetching) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Syncing alerts...
                            </span>
                        )}
                    </div>
                }
                description={
                    historyTarget
                        ? `${historyTarget.userEmail ? `${historyTarget.userEmail} • ` : ""}User ID: ${historyTarget.userId}`
                        : "Account fraud alert timeline"
                }
                footer={
                    <button
                        type="button"
                        onClick={() => setHistoryTarget(null)}
                        className="btn btn-sm bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl"
                    >
                        Close
                    </button>
                }
            >
                {historyTarget && (
                    <FraudAlertsList
                        alerts={userHistoryAlerts}
                        isLoading={isHistoryLoading}
                        isFetching={isHistoryFetching}
                        isError={isHistoryError}
                        errorMessage={
                            historyErrObj?.data?.message ||
                            historyErrObj?.message ||
                            "Failed to load user fraud history."
                        }
                        onRetry={refetchHistory}
                        onReviewAlert={(alert) => setReviewingAlert(alert)}
                        userName={historyTarget.userName}
                        compact
                    />
                )}
            </AZModal>

            {/* Reusable Status Update Modal (PATCH /frauds/:id/status) */}
            <FraudStatusModal
                isOpen={Boolean(activeReviewAlert)}
                onClose={() => setReviewingAlert(null)}
                alert={activeReviewAlert}
                onSuccess={() => {
                    refetch?.();
                    if (historyTarget?.userId) {
                        refetchHistory();
                    }
                }}
            />
        </>
    );
};

export default FraudsTable;
