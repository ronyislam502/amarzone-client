"use client";

import React from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Eye,
  Flame,
  RefreshCw,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { FRAUD_STATUS, TFraud, TFraudStatus } from "@/types/fraud";

export interface FraudStatusMeta {
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
}

export const getFraudStatusMeta = (status?: TFraudStatus | string): FraudStatusMeta => {
  switch ((status || "").toUpperCase()) {
    case FRAUD_STATUS.CONFIRMED:
      return {
        label: "Confirmed Fraud",
        badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/35",
        icon: <Flame className="w-3 h-3 text-rose-400" />,
      };
    case FRAUD_STATUS.INVESTIGATING:
      return {
        label: "Investigating",
        badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/35",
        icon: <SearchCheck className="w-3 h-3 text-sky-400" />,
      };
    case FRAUD_STATUS.PENDING:
      return {
        label: "Pending Review",
        badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
        icon: <AlertTriangle className="w-3 h-3 text-amber-400" />,
      };
    case FRAUD_STATUS.CLEARED:
      return {
        label: "Cleared",
        badgeClass: "bg-teal-500/15 text-teal-300 border-teal-500/35",
        icon: <CheckCircle2 className="w-3 h-3 text-teal-400" />,
      };
    case FRAUD_STATUS.SAFE:
    default:
      return {
        label: "Safe",
        badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
        icon: <ShieldCheck className="w-3 h-3 text-emerald-400" />,
      };
  }
};

export const getRiskScoreMeta = (score = 0) => {
  if (score >= 80) {
    return {
      level: "Critical Risk",
      textClass: "text-rose-400",
      barClass: "bg-rose-500",
    };
  }
  if (score >= 50) {
    return {
      level: "High Risk",
      textClass: "text-orange-400",
      barClass: "bg-orange-500",
    };
  }
  if (score >= 25) {
    return {
      level: "Moderate Risk",
      textClass: "text-amber-400",
      barClass: "bg-amber-400",
    };
  }
  return {
    level: "Low Risk",
    textClass: "text-emerald-400",
    barClass: "bg-emerald-500",
  };
};

export const extractFraudUserField = (
  entity: unknown,
  field: "_id" | "name" | "email" | "role" | "status",
  fallback = ""
): string => {
  if (typeof entity === "object" && entity !== null && field in entity) {
    return String((entity as Record<string, unknown>)[field] || fallback);
  }
  if (field === "_id" && typeof entity === "string") {
    return entity;
  }
  return fallback;
};

export interface FraudAlertsListProps {
  alerts?: TFraud[];
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onReviewAlert?: (alert: TFraud) => void;
  userName?: string;
  compact?: boolean;
}

const FraudAlertsList: React.FC<FraudAlertsListProps> = ({
  alerts = [],
  isLoading = false,
  isFetching = false,
  isError = false,
  errorMessage = "Unable to load fraud alert records.",
  onRetry,
  onReviewAlert,
  userName,
  compact = false,
}) => {
  const unresolvedCount = alerts.filter((a) => !a.isResolved).length;

  return (
    <div
      className={
        compact
          ? "relative overflow-hidden bg-[#100722] border border-white/10 rounded-2xl p-4 sm:p-5"
          : "card relative overflow-hidden bg-[#170d2f] border border-white/10 shadow-2xl rounded-2xl sm:rounded-3xl p-6 sm:p-7"
      }
    >
      <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-rose-400/50 to-transparent pointer-events-none z-20" />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-outline border-white/20 text-slate-300 text-xs px-2.5 py-1">
                Fraud Risk History
              </span>
              <span className="text-xs text-slate-400">
                {alerts.length} {alerts.length === 1 ? "Alert" : "Alerts"}
              </span>
              {unresolvedCount > 0 && (
                <span className="badge badge-sm bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-bold">
                  {unresolvedCount} Unresolved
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
              Fraud Alerts & <span className="text-rose-400">Risk Signals</span>
            </h3>
            <p className="text-xs text-slate-300">
              {`Inspect risk scores, automated trigger signals, and moderator review status${
                userName ? ` for ${userName}` : ""
              }.`}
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
                className={`w-3.5 h-3.5 ${
                  isFetching ? "animate-spin text-amber-400" : ""
                }`}
              />
              <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400">
            <span className="loading loading-spinner loading-md text-amber-400" />
            <span className="text-xs">Loading fraud risk alerts...</span>
          </div>
        ) : isError ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-rose-300">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="text-xs sm:text-sm font-bold text-rose-200">
                  Failed to load fraud history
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
        ) : alerts.length === 0 ? (
          <div className="py-6 sm:py-8 px-4 rounded-2xl bg-black/20 border border-emerald-500/20 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm sm:text-base font-black text-emerald-300">
                Zero Fraud Alerts Recorded
              </h4>
              <p className="text-xs text-slate-300/80 max-w-xl leading-relaxed">
                {`${
                  userName || "This account"
                } currently has a clean trust standing with no recorded fraud risk flags or investigation alerts.`}
              </p>
            </div>
          </div>
        ) : (
          <div
            className={
              compact
                ? "space-y-2.5 max-h-[340px] overflow-y-auto pr-1"
                : "space-y-3"
            }
          >
            {alerts.map((alert, idx) => {
              const statusMeta = getFraudStatusMeta(alert.status);
              const scoreMeta = getRiskScoreMeta(alert.score);
              const reviewerName = extractFraudUserField(
                alert.reviewedBy,
                "name",
                extractFraudUserField(alert.reviewedBy, "email")
              );

              return (
                <div
                  key={alert._id || idx}
                  className="p-4 rounded-2xl bg-black/30 border border-white/10 hover:border-white/20 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.icon}
                        <span>{statusMeta.label}</span>
                      </span>

                      <span
                        className={`text-xs font-black font-mono ${scoreMeta.textClass}`}
                      >
                        Score {alert.score}/100 ({scoreMeta.level})
                      </span>

                      {alert.isResolved ? (
                        <span className="badge badge-success badge-sm text-[10px] font-bold">
                          Resolved
                        </span>
                      ) : (
                        <span className="badge badge-outline border-amber-400/40 text-amber-300 badge-sm text-[10px] font-bold">
                          Active Flag
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-500" />
                        {alert.createdAt
                          ? new Date(alert.createdAt).toLocaleDateString()
                          : "Recent"}
                      </span>

                      {onReviewAlert && (
                        <button
                          type="button"
                          onClick={() => onReviewAlert(alert)}
                          className="btn btn-xs bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 rounded-lg gap-1 cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>Update</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Score bar */}
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${scoreMeta.barClass}`}
                      style={{
                        width: `${Math.min(Math.max(alert.score || 0, 0), 100)}%`,
                      }}
                    />
                  </div>

                  {/* Reasons */}
                  {alert.reasons && alert.reasons.length > 0 && (
                    <ul className="space-y-1 text-xs text-slate-300">
                      {alert.reasons.map((reason, rIdx) => (
                        <li key={rIdx} className="flex items-start gap-1.5">
                          <span className="text-rose-400 mt-0.5">•</span>
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Reviewer & Notes */}
                  {(alert.notes || reviewerName) && (
                    <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
                      {alert.notes && (
                        <p className="text-slate-300 flex items-center gap-1">
                          <Eye className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>{alert.notes}</span>
                        </p>
                      )}
                      {reviewerName && (
                        <span className="text-slate-400">
                          Reviewed by: <strong className="text-slate-200">{reviewerName}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FraudAlertsList;
