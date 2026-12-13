'use client';

import React, { Suspense, useMemo, useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "react-toastify";
import CustomerOrdersBread from "./CustomerOrdersBread";
import CustomerOrdersHeader from "./CustomerOrdersHeader";
import CustomerOrdersStats from "./CustomerOrdersStats";
import CustomerOrdersFilter, { OrdersFilterState } from "./CustomerOrdersFilter";
import CustomerOrdersTable from "./CustomerOrdersTable";
import { useDebounce } from "@/components/shared/Debaounce";
import { useMyOrdersQuery, useOrderRefundMutation, useUpdateOrderMutation } from "@/redux/features/order/orderApi";
import { useCreateDisputeMutation } from "@/redux/features/dispute/disputeApi";
import OrderRefundModal from "@/components/shared/OrderRefundModal";
import AZModal from "@/components/shared/AZModal";
import AZInput from "@/components/shared/form/AZInput";
import AZTextarea from "@/components/shared/form/AZTextarea";
import { TOrder } from "@/types/order";
import OrderListSkeleton from "@/components/shared/skeleton/OrderListSkeleton";

const LIMIT = 10;

const CustomerOrdersData = () => {
    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState<OrdersFilterState>({
        search: "",
        status: "",
        paymentStatus: "",
        sort: "",
    });

    const [updateOrder] = useUpdateOrderMutation();
    const [orderRefund, { isLoading: isRefunding }] = useOrderRefundMutation();
    const [createDispute, { isLoading: isCreatingDispute }] = useCreateDisputeMutation();
    const [refundTargetOrder, setRefundTargetOrder] = useState<TOrder | null>(null);
    const [disputeTargetOrder, setDisputeTargetOrder] = useState<TOrder | null>(null);
    const [disputeReason, setDisputeReason] = useState("");
    const [disputeDetails, setDisputeDetails] = useState("");
    const [disputeEvidenceText, setDisputeEvidenceText] = useState("");
    const debouncedSearch = useDebounce(
        filters.search || "",
        500
    );

    // Query server for customer purchases scoped to authenticated user
    const {
        data: ordersData,
        isLoading,
        isError,
        error,
        refetch,
        isFetching,
    } = useMyOrdersQuery({
        search: debouncedSearch,
        sort: filters.sort,
        page: String(page),
        limit: String(LIMIT),
        status: filters.status,
    });

    const rawOrders = (ordersData?.data as TOrder[]) || [];
    const meta = ordersData?.meta;

    // Client-side fallback filtering/sorting
    const filteredOrders = useMemo(() => {
        let result = [...rawOrders];

        // Search filter (Order number, product title, seller name)
        const term = (filters.search || "").trim().toLowerCase();
        if (term) {
            result = result.filter((order) => {
                const orderNo = (order.orderNo || "").toLowerCase();
                const orderId = (order._id || "").toLowerCase();
                const vendor = typeof order.vendor === "object" ? order.vendor : null;
                const vendorName = (vendor?.name || "").toLowerCase();

                const productMatch = order.products?.some((p) => {
                    const title = (p.variant?.product?.title || "").toLowerCase();
                    return title.includes(term);
                });

                return (
                    orderNo.includes(term) ||
                    orderId.includes(term) ||
                    vendorName.includes(term) ||
                    Boolean(productMatch)
                );
            });
        }

        // Fulfillment status filter
        if (filters.status) {
            result = result.filter((order) => {
                const status = (order.status || "").toUpperCase();
                return status === filters.status.toUpperCase();
            });
        }

        // Payment status filter
        if (filters.paymentStatus) {
            result = result.filter((order) => {
                const paymentStatus = (order.paymentStatus || "").toUpperCase();
                return paymentStatus === filters.paymentStatus.toUpperCase();
            });
        }

        // Sort order
        if (filters.sort === "oldest") {
            result.sort(
                (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
            );
        } else if (filters.sort === "total_desc") {
            result.sort((a, b) => Number(b.totalPrice || 0) - Number(a.totalPrice || 0));
        } else if (filters.sort === "total_asc") {
            result.sort((a, b) => Number(a.totalPrice || 0) - Number(b.totalPrice || 0));
        } else {
            // Default newest first
            result.sort(
                (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
            );
        }

        return result;
    }, [rawOrders, filters.search, filters.status, filters.paymentStatus, filters.sort]);

    const handleFilterChange = (newFilters: Partial<OrdersFilterState>) => {
        setFilters((prev) => ({ ...prev, ...newFilters }));
        setPage(1);
    };

    const handleResetFilters = () => {
        setFilters({
            search: "",
            status: "",
            paymentStatus: "",
            sort: "",
        });
        setPage(1);
    };

    const handleCancelOrder = async (orderId: string, orderNo: string) => {
        const confirmed = window.confirm(
            `Are you sure you want to cancel order "${orderNo || "this order"}"?`
        );
        if (!confirmed) return;

        try {
            const res = await updateOrder({
                id: orderId,
                data: { status: "CANCELLED" },
            }).unwrap();
            toast.success(res?.message || `Order ${orderNo} cancelled successfully.`);
            refetch();
        } catch (err: any) {
            toast.error(err?.data?.message || "Failed to cancel order.");
        }
    };

    const handleConfirmRefund = async (order: TOrder) => {
        const orderNo = order.orderNo || `#ORD-${order._id.slice(-6).toUpperCase()}`;
        try {
            const res = await orderRefund(order._id).unwrap();
            toast.success(res?.message || `Order ${orderNo} refunded successfully.`);
            setRefundTargetOrder(null);
            refetch();
        } catch (err: unknown) {
            const apiErr = err as { data?: { message?: string }; message?: string };
            toast.error(
                apiErr?.data?.message || apiErr?.message || "Failed to process refund request."
            );
        }
    };

    const handleOpenDisputeModal = (order: TOrder) => {
        setDisputeTargetOrder(order);
        setDisputeReason("");
        setDisputeDetails("");
        setDisputeEvidenceText("");
    };

    const handleCloseDisputeModal = () => {
        if (isCreatingDispute) return;
        setDisputeTargetOrder(null);
        setDisputeReason("");
        setDisputeDetails("");
        setDisputeEvidenceText("");
    };

    const handleCreateDisputeSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!disputeTargetOrder?._id) return;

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
                order: disputeTargetOrder._id,
                reason,
                details,
                ...(rawEvidenceUrls.length > 0 ? { evidenceUrls: rawEvidenceUrls } : {}),
            }).unwrap();

            toast.success(
                res?.message ||
                    `Dispute filed successfully for ${disputeTargetOrder.orderNo || "order"}.`
            );
            setDisputeTargetOrder(null);
            setDisputeReason("");
            setDisputeDetails("");
            setDisputeEvidenceText("");
            refetch();
        } catch (err: unknown) {
            const apiErr = err as { data?: { message?: string }; message?: string };
            toast.error(
                apiErr?.data?.message || apiErr?.message || "Failed to submit dispute."
            );
        }
    };

    return (
        <div className="space-y-6">
            <CustomerOrdersBread />

            <CustomerOrdersHeader
                onRefresh={refetch}
                isRefreshing={isFetching}
            />

            {/* Stats Overview */}
            <CustomerOrdersStats
                orders={rawOrders}
                isLoading={isLoading}
                meta={meta}
            />

            {/* Filter and Search Bar */}
            <CustomerOrdersFilter
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleResetFilters}
            />

            {/* Orders Table */}
            <Suspense fallback={<OrderListSkeleton count={5} />}>
                <CustomerOrdersTable
                    orders={filteredOrders}
                    meta={meta}
                    isLoading={isLoading}
                    isError={isError}
                    error={error}
                    refetch={refetch}
                    isFetching={isFetching}
                    page={page}
                    limit={LIMIT}
                    onPageChange={setPage}
                    onCancelOrder={handleCancelOrder}
                    onRefundOrder={(order) => setRefundTargetOrder(order)}
                    onDisputeOrder={handleOpenDisputeModal}
                />
            </Suspense>

            <OrderRefundModal
                isOpen={Boolean(refundTargetOrder)}
                onClose={() => setRefundTargetOrder(null)}
                order={refundTargetOrder}
                onConfirm={handleConfirmRefund}
                isLoading={isRefunding}
                role="CUSTOMER"
            />

            <AZModal
                isOpen={Boolean(disputeTargetOrder)}
                onClose={handleCloseDisputeModal}
                title={
                    <div className="flex items-center gap-2">
                        <span>Open Order Dispute</span>
                        {disputeTargetOrder && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-black uppercase tracking-wider font-mono">
                                {disputeTargetOrder.orderNo || `#ORD-${disputeTargetOrder._id.slice(-6).toUpperCase()}`}
                            </span>
                        )}
                    </div>
                }
                description="Submit a dispute claim for a delivered order with supporting details and optional evidence URLs"
                icon={<ShieldAlert className="w-5 h-5 text-rose-400" />}
                size="md"
            >
                {disputeTargetOrder && (
                    <form onSubmit={handleCreateDisputeSubmit} className="space-y-4 pt-1 text-xs">
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 flex items-start gap-2 leading-relaxed">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <span>
                                Only delivered orders are eligible, and one active dispute per order/vendor is permitted.
                            </span>
                        </div>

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
                                onClick={handleCloseDisputeModal}
                                disabled={isCreatingDispute}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={isCreatingDispute}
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
                )}
            </AZModal>
        </div>
    );
};

export default CustomerOrdersData;
