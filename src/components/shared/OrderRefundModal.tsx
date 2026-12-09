"use client";

import React from "react";
import { AlertTriangle, DollarSign, Loader2, RotateCcw } from "lucide-react";
import AZModal from "@/components/shared/AZModal";
import { TOrder } from "@/types/order";

export interface OrderRefundModalProps {
    isOpen: boolean;
    onClose: () => void;
    order: TOrder | null;
    onConfirm: (order: TOrder) => void;
    isLoading?: boolean;
    role?: "ADMIN" | "VENDOR" | "CUSTOMER";
}

const OrderRefundModal: React.FC<OrderRefundModalProps> = ({
    isOpen,
    onClose,
    order,
    onConfirm,
    isLoading = false,
    role = "ADMIN",
}) => {
    if (!order) return null;

    const displayOrderNo =
        order.orderNo || `#ORD-${order._id.slice(-6).toUpperCase()}`;
    const totalPrice = Number(order.totalPrice || 0);
    const originalCommission = Number(
        order.commission ?? +(totalPrice * 0.15).toFixed(2)
    );
    const penaltyAmount = +(totalPrice * 0.05).toFixed(2);
    const orderMonth = order.createdAt
        ? new Date(order.createdAt).toLocaleDateString("en-US", {
              month: "short",
              year: "numeric",
          })
        : "Original Month";

    return (
        <AZModal
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-2">
                    <span>Confirm Order Refund</span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px] font-black uppercase tracking-wider font-mono">
                        {displayOrderNo}
                    </span>
                </div>
            }
            description={
                role === "CUSTOMER"
                    ? "Request a 100% full refund to your original payment method"
                    : "Issue a 100% customer refund with commission reversal and 5% vendor penalty"
            }
            icon={<RotateCcw className="w-5 h-5 text-purple-400" />}
            size="md"
        >
            <div className="space-y-4 pt-1 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#100722] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-slate-300">
                        <span>Customer Refund (100%):</span>
                        <span className="font-black text-emerald-400 flex items-center gap-0.5">
                            <DollarSign className="w-3.5 h-3.5" />
                            {totalPrice.toFixed(2)}
                        </span>
                    </div>

                    {role !== "CUSTOMER" && (
                        <>
                            <div className="flex items-center justify-between text-slate-400">
                                <span>Original Commission Reversed (15%):</span>
                                <span className="font-bold text-sky-300">
                                    ${originalCommission.toFixed(2)} returned
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-400">
                                <span>Vendor Refund Penalty (5%):</span>
                                <span className="font-bold text-rose-400">
                                    -${penaltyAmount.toFixed(2)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-white/10">
                                <span>Profit Deduction Month:</span>
                                <span className="font-bold text-amber-300">
                                    {orderMonth} & Total Profit
                                </span>
                            </div>
                        </>
                    )}
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 flex items-start gap-2.5 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p>
                        {role === "CUSTOMER"
                            ? "Eligible for paid unshipped orders or shipped orders with an approved refund dispute. Once refunded, this action cannot be undone."
                            : `Confirming this refund will return 100% ($${totalPrice.toFixed(2)}) to the customer, reverse the 15% website commission, and apply the 5% (-$${penaltyAmount.toFixed(2)}) adjustment to the ${orderMonth} vendor profit.`}
                    </p>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={() => onConfirm(order)}
                        disabled={isLoading}
                        className="px-5 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 border border-purple-400/40 shadow-lg shadow-purple-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Processing Refund...</span>
                            </>
                        ) : (
                            <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Confirm Refund</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </AZModal>
    );
};

export const canRefundOrder = (order: TOrder): boolean => {
    const status = (order.status || "").toUpperCase();
    const paymentStatus = (order.paymentStatus || "").toUpperCase();
    return paymentStatus === "PAID" && status !== "REFUNDED" && status !== "CANCELLED";
};

export const OrderRefundDetailsCard: React.FC<{ order: TOrder }> = ({ order }) => {
    if (!order.refund) return null;

    return (
        <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/25 space-y-1.5 text-xs">
            <div className="font-bold text-purple-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Refund Settlement Details
                </span>
                {order.refund.refundInitiatorRole && (
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/30 text-purple-200">
                        By {order.refund.refundInitiatorRole}
                    </span>
                )}
            </div>
            <div className="flex items-center justify-between text-slate-300">
                <span>Customer Refund Amount:</span>
                <span className="font-black text-emerald-400">
                    ${Number(order.refund.refundAmount ?? order.totalPrice ?? 0).toFixed(2)}
                </span>
            </div>
            {order.refund.refundedAt && (
                <div className="flex items-center justify-between text-slate-400">
                    <span>Refunded At:</span>
                    <span>
                        {new Date(order.refund.refundedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                        })}
                    </span>
                </div>
            )}
            {order.refund.refundReason && (
                <div className="text-[11px] text-slate-400 pt-1 border-t border-purple-500/15">
                    <strong>Reason:</strong> {order.refund.refundReason}
                </div>
            )}
        </div>
    );
};

export default OrderRefundModal;
