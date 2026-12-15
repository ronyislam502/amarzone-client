"use client";

import React from "react";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Flame,
  RefreshCw,
} from "lucide-react";
import { TSlaViolation } from "@/types/health";

export interface HealthViolationsListProps {
  violations?: TSlaViolation[];
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  audience?: "vendor" | "admin";
  vendorName?: string;
  compact?: boolean;
}

const formatMetricName = (metric?: string) => {
  switch (metric) {
    case "ORDER_DEFECT_RATE":
      return "Order Defect Rate (ODR)";
    case "LATE_SHIPMENT_RATE":
      return "Late Shipment Rate (LSR)";
    case "CANCELLATION_RATE":
      return "Pre-fulfillment Cancellation Rate (CR)";
    case "VALID_TRACKING_RATE":
      return "Valid Tracking Rate (VTR)";
    default:
      return metric || "Performance Metric";
  }
};

const isSuspensionSeverity = (severity?: string) =>
  severity?.trim().toUpperCase() === "SUSPENSION";

const getSeverityBadge = (severity?: string) => {
  if (isSuspensionSeverity(severity)) {
    return (
      <span className="badge badge-error gap-1 text-[11px] font-black bg-rose-500/20 text-rose-300 border-rose-500/40">
        <Flame className="w-3 h-3 text-rose-400" />
        Suspension Escalation
      </span>
    );
  }
  return (
    <span className="badge badge-warning gap-1 text-[11px] font-black bg-amber-500/20 text-amber-300 border-amber-500/40">
      <AlertTriangle className="w-3 h-3 text-amber-400" />
      Official Warning
    </span>
  );
};

const HealthViolationsList: React.FC<HealthViolationsListProps> = ({
  violations = [],
  isLoading = false,
  isFetching = false,
  isError = false,
  errorMessage = "Unable to load SLA violation records.",
  onRetry,
  audience = "vendor",
  vendorName,
  compact = false,
}) => {
  const isAdmin = audience === "admin";
  const unresolvedCount = violations.filter((v) => !v.isResolved).length;

  return (
    <div
      className={
        compact
          ? "relative overflow-hidden bg-[#100722] border border-white/10 rounded-2xl p-4 sm:p-5"
          : "card relative overflow-hidden bg-[#170d2f] border border-white/10 shadow-2xl rounded-2xl sm:rounded-3xl p-6 sm:p-7"
      }
    >
      <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-rose-400/40 to-transparent pointer-events-none z-20" />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-outline border-white/20 text-slate-300 text-xs px-2.5 py-1">
                {isAdmin ? "Merchant SLA Compliance Log" : "Compliance Log"}
              </span>
              <span className="text-xs text-slate-400">
                {violations.length}{" "}
                {violations.length === 1 ? "Notice" : "Notices"}
              </span>
              {unresolvedCount > 0 && (
                <span className="badge badge-sm bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-bold">
                  {unresolvedCount} Active
                </span>
              )}
            </div>
            <h3
              className={
                compact
                  ? "text-base sm:text-lg font-black text-white"
                  : "text-xl sm:text-2xl font-black text-white"
              }
            >
              Policy Violations &{" "}
              <span className="text-rose-400">SLA Notices</span>
            </h3>
            <p className="text-xs text-slate-300">
              {isAdmin
                ? `Review marketplace SLA violations, warning triggers, and compliance history${vendorName ? ` for ${vendorName}` : ""}.`
                : "Review any official marketplace SLA violations, warning triggers, or account restriction notices."}
            </p>
          </div>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isLoading || isFetching}
              className="btn btn-xs sm:btn-sm bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 rounded-xl self-start sm:self-center shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-amber-400" : ""}`}
              />
              <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>

        {/* Content State */}
        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400">
            <span className="loading loading-spinner loading-md text-amber-400" />
            <span className="text-xs">Checking violation history...</span>
          </div>
        ) : isError ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-rose-300">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="text-xs sm:text-sm font-bold text-rose-200">
                  Failed to load SLA violations
                </h4>
                <p className="text-xs text-rose-300/80">{errorMessage}</p>
              </div>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="btn btn-xs sm:btn-sm bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 rounded-xl shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        ) : violations.length === 0 ? (
          <div className="py-6 sm:py-8 px-4 rounded-2xl bg-black/20 border border-emerald-500/20 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm sm:text-base font-black text-emerald-300">
                Zero Policy Violations Recorded
              </h4>
              <p className="text-xs text-slate-300/80 max-w-xl leading-relaxed">
                {isAdmin
                  ? `${vendorName || "This vendor"} currently has no active SLA strikes or policy restrictions recorded.`
                  : "Your store currently has no active SLA strikes or policy restrictions. Continue shipping orders on time and resolving buyer inquiries to keep this flawless record."}
              </p>
            </div>
          </div>
        ) : (
          <div className={compact ? "space-y-2.5 max-h-[340px] overflow-y-auto pr-1" : "space-y-3"}>
            {violations.map((v, idx) => {
              const isSuspension = isSuspensionSeverity(v.severity);
              const guidanceText = isAdmin
                ? isSuspension
                  ? "Escalated to suspension level; vendor Plan of Action required."
                  : "Warning threshold breached; monitor before next SLA evaluation."
                : isSuspension
                  ? "Contact Partner Support to submit a Plan of Action."
                  : "Improve metric before next review cycle to prevent escalation.";

              return (
                <div
                  key={v._id || idx}
                  className="p-4 sm:p-5 rounded-2xl bg-black/30 border border-white/10 hover:border-white/20 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {getSeverityBadge(v.severity)}
                      <span className="text-xs font-black text-white">
                        {formatMetricName(v.metric)}
                      </span>
                      {v.isResolved ? (
                        <span className="badge badge-success badge-sm text-[10px] font-bold">
                          Resolved
                        </span>
                      ) : (
                        <span className="badge badge-outline border-amber-400/40 text-amber-300 badge-sm text-[10px] font-bold">
                          Active Action Required
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-300 flex flex-wrap items-center gap-3">
                      <span>
                        Recorded Value:{" "}
                        <strong className="text-rose-400 font-extrabold">
                          {v.actualValue}%
                        </strong>
                      </span>
                      <span className="text-slate-500">•</span>
                      <span>
                        Logged on:{" "}
                        <span className="text-slate-400">
                          {v.createdAt
                            ? new Date(v.createdAt).toLocaleDateString()
                            : "Recent"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    <span
                      className={`text-[11px] text-slate-400 max-w-xs md:text-right ${
                        compact ? "block" : "hidden lg:block"
                      }`}
                    >
                      {guidanceText}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default HealthViolationsList;
