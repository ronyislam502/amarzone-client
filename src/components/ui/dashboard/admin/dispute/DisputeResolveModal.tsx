"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ShieldAlert,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Scale,
  FileText,
  User,
  Store,
  Package,
  Calendar,
  Save,
  Clock,
} from "lucide-react";
import { toast } from "react-toastify";
import { FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DECISION_TYPE,
  DISPUTE_STATUS,
  TDispute,
  TDisputeAudience,
  TDecisionType,
  TDisputeStatus,
} from "@/types/dispute";
import { useUpdateDisputeMutation } from "@/redux/features/dispute/disputeApi";
import AZModal from "@/components/shared/AZModal";
import AZForm from "@/components/shared/form/AZFrom";
import AZSelect from "@/components/shared/form/AZSelect";
import AZTextarea from "@/components/shared/form/AZTextarea";
import { disputeDecisionSchema } from "@/schema/Dispute";

export interface DisputeResolveModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispute?: TDispute | null;
  refetch?: () => void;
  audience?: TDisputeAudience;
}

const statusOptions = [
  { value: DISPUTE_STATUS.OPEN, label: "Open (Pending Intake)" },
  { value: DISPUTE_STATUS.UNDER_REVIEW, label: "Under Review (Active Arbitration)" },
  { value: DISPUTE_STATUS.RESOLVED, label: "Resolved (Customer Accorded)" },
  { value: DISPUTE_STATUS.REJECTED, label: "Rejected (Claim Denied)" },
];

const decisionOptions = [
  { value: DECISION_TYPE.REFUNDED, label: "Grant Refund to Customer" },
  { value: DECISION_TYPE.REJECTED, label: "Reject Dispute (Uphold Vendor)" },
];

const getEntityLabel = (
  entity: unknown,
  fallback: string
): string => {
  if (typeof entity === "object" && entity !== null) {
    const typed = entity as { name?: string; email?: string };
    return typed.name || typed.email || fallback;
  }
  return fallback;
};

const getEntityEmail = (entity: unknown): string => {
  if (typeof entity === "object" && entity !== null && "email" in entity) {
    return String((entity as { email?: string }).email || "");
  }
  return "";
};

const getErrorMessage = (err: unknown, fallback: string): string => {
  const typed = err as { data?: { message?: string }; message?: string } | undefined;
  return typed?.data?.message || typed?.message || fallback;
};

const DisputeResolveModal = ({
  isOpen,
  onClose,
  dispute,
  refetch,
  audience = "admin",
}: DisputeResolveModalProps) => {
  const isAdmin = audience === "admin";
  const [statusEdit, setStatusEdit] = useState<{ id: string; status: string } | null>(null);
  const [tabState, setTabState] = useState<{ id: string; tab: "overview" | "arbitrate" } | null>(null);

  const selectedStatus =
    dispute && statusEdit?.id === dispute._id ? statusEdit.status : dispute?.status || "";
  const activeTab =
    dispute && tabState?.id === dispute._id ? tabState.tab : "overview";

  const [updateDispute, { isLoading: isUpdatingDispute }] =
    useUpdateDisputeMutation();

  const handleClose = () => {
    setStatusEdit(null);
    setTabState(null);
    onClose();
  };

  const handleStatusUpdate = async () => {
    if (!isAdmin || !dispute?._id || !selectedStatus) return;
    try {
      await updateDispute({
        id: dispute._id,
        data: { status: selectedStatus as TDisputeStatus },
      }).unwrap();
      toast.success("Dispute status updated successfully!");
      refetch?.();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update dispute status"));
    }
  };

  const handleDecisionSubmit = async (data: FieldValues) => {
    if (!isAdmin || !dispute?._id) return;
    const decision = data.decision as TDecisionType;
    const notes = String(data.notes || "").trim();

    try {
      await updateDispute({
        id: dispute._id,
        data: {
          decision,
          status:
            decision === DECISION_TYPE.REFUNDED
              ? DISPUTE_STATUS.RESOLVED
              : DISPUTE_STATUS.REJECTED,
          notes,
        },
      }).unwrap();
      toast.success(
        decision === DECISION_TYPE.REFUNDED
          ? "Dispute resolved and full customer refund processed!"
          : "Arbitration ruling submitted successfully!"
      );
      refetch?.();
      setTabState({ id: dispute._id, tab: "overview" });
    } catch (err: unknown) {
      toast.error(
        getErrorMessage(err, "Failed to submit arbitration decision")
      );
    }
  };

  if (!dispute) return null;

  const hasDecision = Boolean(dispute.decision);
  const customerName = getEntityLabel(dispute.customer, "Customer");
  const customerEmail = getEntityEmail(dispute.customer);
  const vendorName = getEntityLabel(dispute.vendor, "Vendor Store");
  const vendorEmail = getEntityEmail(dispute.vendor);
  const resolvedByName = getEntityLabel(dispute.resolvedBy, "Marketplace Arbitrator");

  const orderObj =
    typeof dispute.order === "object" && dispute.order !== null
      ? (dispute.order as { _id?: string; orderNo?: string; totalPrice?: number })
      : null;
  const orderId = orderObj?._id || String(dispute.order || "");
  const orderLabel =
    orderObj?.orderNo ||
    (orderId ? `#ORD-${orderId.slice(-6).toUpperCase()}` : "N/A");

  const statusBadgeColor =
    dispute.status === "OPEN"
      ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
      : dispute.status === "UNDER_REVIEW"
      ? "bg-sky-500/10 text-sky-400 border-sky-500/20"
      : dispute.status === "RESOLVED"
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      : "bg-rose-500/10 text-rose-400 border-rose-500/20";

  return (
    <AZModal
      isOpen={isOpen && Boolean(dispute)}
      onClose={handleClose}
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span>{isAdmin ? "Mediate Dispute" : "Dispute Case Details"}</span>
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${statusBadgeColor}`}
          >
            {dispute.status}
          </span>
          {dispute.decision && (
            <span
              className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${
                dispute.decision === DECISION_TYPE.REFUNDED
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : "bg-rose-500/15 text-rose-300 border-rose-500/30"
              }`}
            >
              {dispute.decision}
            </span>
          )}
        </div>
      }
      description={`Case #${dispute._id.slice(-6).toUpperCase()} — ${
        isAdmin
          ? "Dispute claim mediation and binding escrow ruling"
          : "Order dispute record, submitted evidence, and arbitration outcome"
      }`}
      icon={<ShieldAlert className="w-5 h-5 text-error" />}
      size="lg"
    >
      <div className="space-y-4 pt-1">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-[#100722] p-1 rounded-xl border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setTabState({ id: dispute._id, tab: "overview" })}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "overview"
                ? "bg-error text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isAdmin ? "Case Overview & Status" : "Case Overview"}</span>
          </button>
          <button
            type="button"
            onClick={() => setTabState({ id: dispute._id, tab: "arbitrate" })}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "arbitrate"
                ? "bg-error text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>
              {isAdmin
                ? hasDecision
                  ? "Arbitration Ruling (Issued)"
                  : "Issue Ruling / Decision"
                : "Arbitration Outcome"}
            </span>
          </button>
        </div>

        {/* Tab 1: Case Overview */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs">
              <div>
                <span className="text-slate-400 font-medium flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-error" />
                  Order Reference
                </span>
                <p className="font-mono font-bold text-white mt-0.5 truncate">
                  {orderLabel}
                </p>
                {orderObj?.totalPrice !== undefined && (
                  <p className="text-[10px] text-amber-400 font-bold mt-0.5">
                    Total: ${Number(orderObj.totalPrice).toFixed(2)}
                  </p>
                )}
              </div>

              <div>
                <span className="text-slate-400 font-medium flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-info" />
                  Claimant (Customer)
                </span>
                <p className="font-bold text-white mt-0.5 truncate">{customerName}</p>
                {customerEmail && (
                  <p className="text-[10px] text-slate-400 truncate">{customerEmail}</p>
                )}
              </div>

              <div>
                <span className="text-slate-400 font-medium flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-warning" />
                  Respondent (Vendor)
                </span>
                <p className="font-bold text-white mt-0.5 truncate">{vendorName}</p>
                {vendorEmail && (
                  <p className="text-[10px] text-slate-400 truncate">{vendorEmail}</p>
                )}
              </div>
            </div>

            {/* Reason & Statement */}
            <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2 text-xs">
              <div>
                <span className="text-[11px] font-bold text-error uppercase tracking-wider">
                  Claim Reason
                </span>
                <h4 className="text-sm font-extrabold text-white mt-0.5">
                  {dispute.reason}
                </h4>
              </div>

              <div className="pt-1.5 border-t border-white/10">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Detailed Statement
                </span>
                <p className="text-slate-200 mt-1 leading-relaxed whitespace-pre-wrap bg-black/30 p-2.5 rounded-xl border border-white/5">
                  {dispute.details || "No additional text details provided."}
                </p>
              </div>
            </div>

            {/* Evidence Images */}
            {dispute.evidenceUrls && dispute.evidenceUrls.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-300">
                  Attached Evidence ({dispute.evidenceUrls.length})
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {dispute.evidenceUrls.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`View Evidence ${idx + 1}`}
                      className="relative w-16 h-16 rounded-xl overflow-hidden border border-white/15 bg-black/40 group shadow-sm hover:border-amber-400/50 transition-colors"
                    >
                      <Image
                        src={url}
                        alt={`Evidence ${idx + 1}`}
                        width={64}
                        height={64}
                        unoptimized
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Admin Status Modification OR Read-only Ruling Preview */}
            {isAdmin ? (
              <div className="p-3.5 rounded-2xl bg-[#100722] border border-error/30 space-y-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-error" />
                  Update Dispute Status
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <AZSelect
                      name="disputeStatusSelect"
                      placeholder="Select new status..."
                      options={statusOptions}
                      value={selectedStatus || dispute.status}
                      onChange={(e) =>
                        setStatusEdit({ id: dispute._id, status: e.target.value })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleStatusUpdate}
                    disabled={
                      isUpdatingDispute ||
                      !selectedStatus ||
                      selectedStatus === dispute.status
                    }
                    className="px-4 py-2.5 rounded-xl bg-error hover:bg-error/90 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {isUpdatingDispute ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>Save Status</span>
                  </button>
                </div>
              </div>
            ) : (
              dispute.notes && (
                <div className="p-3.5 rounded-2xl bg-[#100722] border border-white/10 space-y-1.5 text-xs">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Latest Arbitration Note
                  </span>
                  <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {dispute.notes}
                  </p>
                </div>
              )
            )}
          </div>
        )}

        {/* Tab 2: Arbitration Ruling */}
        {activeTab === "arbitrate" && (
          <div className="space-y-4">
            {hasDecision ? (
              <div
                className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
                  dispute.decision === DECISION_TYPE.REFUNDED
                    ? "bg-emerald-500/10 border-emerald-500/20"
                    : "bg-rose-500/10 border-rose-500/20"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`w-5 h-5 ${
                        dispute.decision === DECISION_TYPE.REFUNDED
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    />
                    <span className="font-extrabold text-sm text-white">
                      Binding Ruling Issued
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-black uppercase text-[10px] ${
                      dispute.decision === DECISION_TYPE.REFUNDED
                        ? "bg-emerald-400/20 text-emerald-300"
                        : "bg-rose-400/20 text-rose-300"
                    }`}
                  >
                    Decision: {dispute.decision}
                  </span>
                </div>

                {dispute.notes && (
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <span className="text-slate-400 font-semibold block">
                      Arbitration Notes
                    </span>
                    <p className="text-slate-200 bg-black/40 p-3 rounded-xl border border-white/10 leading-relaxed whitespace-pre-wrap">
                      {dispute.notes}
                    </p>
                  </div>
                )}

                <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-3 pt-1">
                  {dispute.resolvedBy && (
                    <span>
                      Arbitrated by:{" "}
                      <strong className="text-slate-200">{resolvedByName}</strong>
                    </span>
                  )}
                  {dispute.updatedAt && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      {new Date(dispute.updatedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ) : isAdmin ? (
              <AZForm
                onSubmit={handleDecisionSubmit}
                resolver={zodResolver(disputeDecisionSchema)}
                defaultValues={{
                  decision: DECISION_TYPE.REFUNDED,
                  notes: "",
                }}
              >
                <div className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-error/10 border border-error/20 text-xs text-rose-300">
                    <strong>Arbitration Rules:</strong> Approving{" "}
                    <strong>REFUNDED</strong> resolves the dispute, automatically issues
                    a 100% customer order refund with standard vendor refund penalty
                    accounting, and notifies the customer.
                  </div>

                  <AZSelect
                    label="Binding Decision"
                    name="decision"
                    options={decisionOptions}
                  />

                  <AZTextarea
                    label="Arbitration Rationale & Settlement Notes"
                    name="notes"
                    placeholder="Document justification for ruling, refund deduction details, or policy reference..."
                    rows={4}
                  />

                  <div className="pt-3 flex justify-end gap-2 border-t border-white/10">
                    <button
                      type="submit"
                      disabled={isUpdatingDispute}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-error to-rose-600 hover:from-error/90 hover:to-rose-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-error/20 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isUpdatingDispute ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting Ruling...</span>
                        </>
                      ) : (
                        <>
                          <Scale className="w-4 h-4" />
                          <span>Submit Binding Decision</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </AZForm>
            ) : (
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3 text-xs text-amber-200">
                <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-white">
                    Awaiting Admin Arbitration Ruling
                  </h4>
                  <p className="text-slate-300 leading-relaxed">
                    Current status is <strong>{dispute.status}</strong>. Once a
                    marketplace administrator finalizes this case, the binding
                    decision and resolution notes will appear here.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Close */}
        <div className="pt-3 flex justify-end border-t border-white/10">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
          >
            Close Modal
          </button>
        </div>
      </div>
    </AZModal>
  );
};

export default DisputeResolveModal;
