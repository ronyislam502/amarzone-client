"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Loader2,
  Mail,
  Save,
  ShieldAlert,
  User,
} from "lucide-react";
import { toast } from "react-toastify";
import AZModal from "@/components/shared/AZModal";
import AZSelect, { TAZSelectOption } from "@/components/shared/form/AZSelect";
import AZTextarea from "@/components/shared/form/AZTextarea";
import {
  extractFraudUserField,
  getFraudStatusMeta,
  getRiskScoreMeta,
} from "@/components/shared/FraudAlertsList";
import { useUpdateFraudStatusMutation } from "@/redux/features/fraud/fraudApi";
import { FRAUD_STATUS, TFraud, TFraudStatus } from "@/types/fraud";

export interface FraudStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  alert?: TFraud | null;
  onSuccess?: () => void;
}

const fraudStatusOptions: TAZSelectOption[] = [
  { value: FRAUD_STATUS.PENDING, label: "Pending Review" },
  { value: FRAUD_STATUS.INVESTIGATING, label: "Investigating" },
  { value: FRAUD_STATUS.CONFIRMED, label: "Confirmed Fraud" },
  { value: FRAUD_STATUS.CLEARED, label: "Cleared (Mark Resolved)" },
  { value: FRAUD_STATUS.SAFE, label: "Safe (Mark Resolved)" },
];

const FraudStatusModal: React.FC<FraudStatusModalProps> = ({
  isOpen,
  onClose,
  alert,
  onSuccess,
}) => {
  const [formEdit, setFormEdit] = useState<{
    id: string;
    status: TFraudStatus;
    notes: string;
  } | null>(null);

  const [updateFraudStatus, { isLoading: isUpdating }] =
    useUpdateFraudStatusMutation();

  const alertId = alert?._id || "";
  const isEditingCurrent = Boolean(alertId && formEdit?.id === alertId);
  const currentStatus: TFraudStatus = isEditingCurrent
    ? (formEdit?.status as TFraudStatus)
    : alert?.status || FRAUD_STATUS.PENDING;
  const currentNotes: string = isEditingCurrent
    ? formEdit?.notes || ""
    : alert?.notes || "";

  const handleClose = () => {
    if (isUpdating) return;
    setFormEdit(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertId) return;

    try {
      const trimmedNotes = currentNotes.trim();
      const res = await updateFraudStatus({
        id: alertId,
        data: {
          status: currentStatus,
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        },
      }).unwrap();

      toast.success(
        res?.message || `Fraud alert status updated to ${currentStatus}.`
      );
      setFormEdit(null);
      onClose();
      onSuccess?.();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      toast.error(
        apiErr?.data?.message ||
          apiErr?.message ||
          "Failed to update fraud alert status."
      );
    }
  };

  if (!alert) return null;

  const userName = extractFraudUserField(
    alert.user,
    "name",
    extractFraudUserField(alert.user, "email", "Account User")
  );
  const userEmail = extractFraudUserField(alert.user, "email");
  const userRole = extractFraudUserField(alert.user, "role");
  const statusMeta = getFraudStatusMeta(alert.status);
  const scoreMeta = getRiskScoreMeta(alert.score);

  return (
    <AZModal
      isOpen={isOpen && Boolean(alert)}
      onClose={handleClose}
      size="md"
      icon={<ShieldAlert className="w-5 h-5 text-rose-400" />}
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span>Review Fraud Alert</span>
          {alertId && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase tracking-wider font-mono">
              #{alertId.slice(-6).toUpperCase()}
            </span>
          )}
        </div>
      }
      description="Inspect flagged risk indicators and update investigation status"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1 text-xs">
        {/* User & Risk Summary */}
        <div className="p-3.5 rounded-2xl bg-[#100722] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-black text-white text-sm truncate">
                  {userName}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  {userEmail && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <Mail className="w-3 h-3 text-slate-500" />
                      {userEmail}
                    </span>
                  )}
                  {userRole && (
                    <span className="badge badge-xs bg-white/10 border-white/15 text-slate-200 font-bold">
                      {userRole}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${statusMeta.badgeClass}`}
            >
              {statusMeta.icon}
              <span>{statusMeta.label}</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Automated Risk Score</span>
              <span className={`font-mono font-black ${scoreMeta.textClass}`}>
                {alert.score}/100 ({scoreMeta.level})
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
          </div>

          {alert.reasons && alert.reasons.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Triggered Signals
              </span>
              <ul className="space-y-1 text-slate-300">
                {alert.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-rose-400">•</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <AZSelect
          name="fraudStatus"
          label="Alert Resolution Status"
          options={fraudStatusOptions}
          value={currentStatus}
          onChange={(e) =>
            setFormEdit({
              id: alertId,
              status: e.target.value as TFraudStatus,
              notes: currentNotes,
            })
          }
          required
        />

        <AZTextarea
          name="fraudNotes"
          label="Moderator Notes (Optional)"
          placeholder="Document investigation findings, account verification result, or enforcement action..."
          rows={3}
          value={currentNotes}
          onChange={(e) =>
            setFormEdit({
              id: alertId,
              status: currentStatus,
              notes: e.target.value,
            })
          }
        />

        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
          Setting status to <strong>SAFE</strong> or <strong>CLEARED</strong>{" "}
          automatically marks this fraud alert as resolved.
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUpdating}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isUpdating}
            className="px-5 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-rose-500 to-orange-600 hover:from-rose-400 hover:to-orange-500 border border-rose-400/40 shadow-lg shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isUpdating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Updating Status...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Status</span>
              </>
            )}
          </button>
        </div>
      </form>
    </AZModal>
  );
};

export default FraudStatusModal;
