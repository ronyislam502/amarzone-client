"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "react-toastify";
import AZModal from "@/components/shared/AZModal";
import AZInput from "@/components/shared/form/AZInput";
import AZSelect, { TAZSelectOption } from "@/components/shared/form/AZSelect";
import AZTextarea from "@/components/shared/form/AZTextarea";
import { useCreateDisputeMutation } from "@/redux/features/dispute/disputeApi";
import { useMyOrdersQuery } from "@/redux/features/order/orderApi";
import { TDispute } from "@/types/dispute";
import { TOrder } from "@/types/order";

export interface CreateDisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  order?: TOrder | null;
  existingDisputes?: TDispute[];
  onSuccess?: () => void;
}

const getEntityId = (val: unknown): string => {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object" && val !== null && "_id" in val) {
    return String((val as { _id?: string })._id || "");
  }
  return "";
};

const CreateDisputeModal: React.FC<CreateDisputeModalProps> = ({
  isOpen,
  onClose,
  order,
  existingDisputes = [],
  onSuccess,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeDetails, setDisputeDetails] = useState("");
  const [disputeEvidenceText, setDisputeEvidenceText] = useState("");

  const [createDispute, { isLoading: isCreatingDispute }] =
    useCreateDisputeMutation();

  const shouldLoadDeliveredOrders = isOpen && !order;
  const { data: deliveredOrdersRes, isLoading: isOrdersLoading } =
    useMyOrdersQuery(
      { status: "DELIVERED", limit: "50", page: "1" },
      { skip: !shouldLoadDeliveredOrders }
    );

  const deliveredOrders = useMemo(
    () => ((deliveredOrdersRes?.data as TOrder[]) || []).filter((o) => (o.status || "").toUpperCase() === "DELIVERED"),
    [deliveredOrdersRes]
  );

  const disputedOrderIds = useMemo(
    () => new Set(existingDisputes.map((d) => getEntityId(d.order)).filter(Boolean)),
    [existingDisputes]
  );

  const disputedVendorIds = useMemo(
    () => new Set(existingDisputes.map((d) => getEntityId(d.vendor)).filter(Boolean)),
    [existingDisputes]
  );

  const orderOptions: TAZSelectOption[] = useMemo(
    () =>
      deliveredOrders.map((item) => {
        const orderNo =
          item.orderNo || `#ORD-${item._id.slice(-6).toUpperCase()}`;
        const vendorName =
          typeof item.vendor === "object" && item.vendor !== null
            ? item.vendor.name || "Merchant"
            : "Merchant";
        const vendorId = getEntityId(item.vendor);
        const alreadyDisputed =
          disputedOrderIds.has(item._id) ||
          (Boolean(vendorId) && disputedVendorIds.has(vendorId));

        return {
          value: item._id,
          disabled: alreadyDisputed,
          label: `${orderNo} — ${vendorName} ($${Number(item.totalPrice || 0).toFixed(2)})${
            alreadyDisputed ? " [Dispute Exists]" : ""
          }`,
        };
      }),
    [deliveredOrders, disputedOrderIds, disputedVendorIds]
  );

  const activeOrder = useMemo(() => {
    if (order) return order;
    return deliveredOrders.find((item) => item._id === selectedOrderId) || null;
  }, [order, deliveredOrders, selectedOrderId]);

  const targetOrderId = order?._id || selectedOrderId;

  const resetFormFields = () => {
    setSelectedOrderId("");
    setDisputeReason("");
    setDisputeDetails("");
    setDisputeEvidenceText("");
  };

  const handleClose = () => {
    if (isCreatingDispute) return;
    resetFormFields();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!targetOrderId) {
      toast.error("Please select a delivered order to dispute.");
      return;
    }

    const reason = disputeReason.trim();
    const details = disputeDetails.trim();

    if (reason.length < 5) {
      toast.error("Dispute reason must be at least 5 characters.");
      return;
    }
    if (details.length < 10) {
      toast.error("Dispute details must be at least 10 characters.");
      return;
    }

    const rawEvidenceUrls = disputeEvidenceText
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    for (const url of rawEvidenceUrls) {
      try {
        new URL(url);
      } catch {
        toast.error(`Invalid evidence URL: ${url}`);
        return;
      }
    }

    try {
      const res = await createDispute({
        order: targetOrderId,
        reason,
        details,
        ...(rawEvidenceUrls.length > 0 ? { evidenceUrls: rawEvidenceUrls } : {}),
      }).unwrap();

      const displayNo =
        activeOrder?.orderNo || `#ORD-${targetOrderId.slice(-6).toUpperCase()}`;
      toast.success(
        res?.message || `Dispute filed successfully for ${displayNo}.`
      );
      resetFormFields();
      onClose();
      onSuccess?.();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      toast.error(
        apiErr?.data?.message || apiErr?.message || "Failed to submit dispute."
      );
    }
  };

  return (
    <AZModal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        <div className="flex items-center gap-2">
          <span>Open Order Dispute</span>
          {activeOrder && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase tracking-wider font-mono">
              {activeOrder.orderNo ||
                `#ORD-${activeOrder._id.slice(-6).toUpperCase()}`}
            </span>
          )}
        </div>
      }
      description="Submit a dispute claim for a delivered order with supporting details and optional evidence URLs"
      icon={<ShieldAlert className="w-5 h-5 text-rose-400" />}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1 text-xs">
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 flex items-start gap-2 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Only delivered orders are eligible, and one active dispute per
            order/vendor is permitted.
          </span>
        </div>

        {!order && (
          <div>
            {isOrdersLoading ? (
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-300 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>Loading your delivered orders...</span>
              </div>
            ) : orderOptions.length === 0 ? (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-200">
                No delivered orders found in your order history.
              </div>
            ) : (
              <AZSelect
                name="disputeOrderSelect"
                label="Delivered Order"
                placeholder="Select a delivered order..."
                options={orderOptions}
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                required
              />
            )}
          </div>
        )}

        <AZInput
          name="disputeReason"
          label="Dispute Reason"
          placeholder="e.g., Damaged item received or wrong variant delivered"
          value={disputeReason}
          onChange={(e) => setDisputeReason(e.target.value)}
          required
        />

        <AZTextarea
          name="disputeDetails"
          label="Issue Details"
          placeholder="Describe what happened with this delivered order (minimum 10 characters)..."
          rows={4}
          value={disputeDetails}
          onChange={(e) => setDisputeDetails(e.target.value)}
        />

        <AZTextarea
          name="disputeEvidenceUrls"
          label="Evidence URLs (Optional)"
          placeholder="Paste image/document URLs separated by commas or new lines (optional)"
          rows={2}
          value={disputeEvidenceText}
          onChange={(e) => setDisputeEvidenceText(e.target.value)}
        />

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleClose}
            disabled={isCreatingDispute}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isCreatingDispute || (!order && orderOptions.length === 0)}
            className="px-5 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-rose-500 to-orange-600 hover:from-rose-400 hover:to-orange-500 border border-rose-400/40 shadow-lg shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isCreatingDispute ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Submitting Dispute...</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Submit Dispute</span>
              </>
            )}
          </button>
        </div>
      </form>
    </AZModal>
  );
};

export default CreateDisputeModal;
