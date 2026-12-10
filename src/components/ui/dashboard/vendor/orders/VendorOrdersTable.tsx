'use client';

import { useState } from "react";
import {
    Calendar,
    CheckCircle2,
    Clock,
    DollarSign,
    Download,
    Edit2,
    Eye,
    Loader2,
    Mail,
    Package,
    RefreshCw,
    RotateCcw,
    ShoppingBag,
    Store,
    Trash2,
    Truck,
    User,
    XCircle,
    Phone,
} from "lucide-react";
import Image from "next/image";
import { TOrder } from "@/types/order";
import { TColumn } from "@/types/table";
import AZTable from "@/components/shared/AZTable";
import AZModal from "@/components/shared/AZModal";
import AZSelect from "@/components/shared/form/AZSelect";
import { canRefundOrder, OrderRefundDetailsCard } from "@/components/shared/OrderRefundModal";
import { useSingleOrderQuery } from "@/redux/features/order/orderApi";
import { TMeta } from "@/types/global";

type TPopulatedCustomer = {
    _id?: string;
    name?: string;
    email?: string;
    phone?: string;
};

type TPopulatedVariant = {
    _id?: string;
    price?: number;
    sku?: string;
    attributes?: { type?: string; value?: string }[];
    product?: {
        _id?: string;
        title?: string;
        thumbnail?: string;
    };
};

type TPopulatedActor = {
    _id?: string;
    name?: string;
    email?: string;
};

const formatOrderDate = (dateValue?: string, includeTime = false): string => {
    if (!dateValue) return "N/A";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "N/A";
    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    });
};

export interface VendorOrdersTableProps {
    orders?: TOrder[];
    meta?: TMeta;
    isLoading?: boolean;
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
    isFetching?: boolean;
    page?: number;
    limit?: number;
    onPageChange?: (page: number) => void;
    onViewOrder?: (order: TOrder) => void;
    onUpdateStatus?: (order: TOrder, newStatus: string) => void;
    onCancelOrder?: (orderId: string, orderNo: string) => void;
    onRefundOrder?: (order: TOrder) => void;
}

const statusOptions = [
    { value: "PENDING", label: "Pending" },
    { value: "UNSHIPPED", label: "Unshipped / Packaging" },
    { value: "SHIPPED", label: "Shipped / Dispatched" },
    { value: "IN_TRANSIT", label: "In Transit" },
    { value: "OUT_OF_DELIVERY", label: "Out For Delivery" },
    { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "REFUNDED", label: "Refunded" },
];

const VendorOrdersTable = ({
    orders = [],
    meta,
    isLoading = false,
    isError = false,
    error,
    refetch,
    isFetching = false,
    page = 1,
    limit = 10,
    onPageChange,
    onViewOrder,
    onUpdateStatus,
    onCancelOrder,
    onRefundOrder,
}: VendorOrdersTableProps) => {
    const [selectedOrder, setSelectedOrder] = useState<TOrder | null>(null);
    const [statusEditOrder, setStatusEditOrder] = useState<TOrder | null>(null);
    const [newStatus, setNewStatus] = useState<string>("");

    const {
        data: singleOrderRes,
        isLoading: isSingleOrderLoading,
        isFetching: isSingleOrderFetching,
        refetch: refetchSingleOrder,
    } = useSingleOrderQuery(selectedOrder?._id || "", {
        skip: !selectedOrder?._id,
    });

    const detailOrder = (singleOrderRes?.data as TOrder | undefined) || selectedOrder;

    const handleView = (order: TOrder) => {
        if (onViewOrder) {
            onViewOrder(order);
        } else {
            setSelectedOrder(order);
        }
    };

    const handleOpenStatusEdit = (order: TOrder) => {
        setStatusEditOrder(order);
        setNewStatus(order.status || "PENDING");
    };

    const handleSaveStatus = () => {
        if (statusEditOrder && newStatus && onUpdateStatus) {
            onUpdateStatus(statusEditOrder, newStatus);
            setStatusEditOrder(null);
        }
    };

    const getFulfillmentBadge = (status: string) => {
        const normalized = (status || "").toUpperCase();
        switch (normalized) {
            case "DELIVERED":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm">
                        <CheckCircle2 className="w-3 h-3" />
                        Delivered
                    </span>
                );
            case "SHIPPED":
            case "IN_TRANSIT":
            case "OUT_OF_DELIVERY":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-sm">
                        <Truck className="w-3 h-3" />
                        {normalized.replace(/_/g, " ")}
                    </span>
                );
            case "CANCELLED":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-sm">
                        <XCircle className="w-3 h-3" />
                        Cancelled
                    </span>
                );
            case "REFUNDED":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-sm">
                        <RotateCcw className="w-3 h-3" />
                        Refunded
                    </span>
                );
            case "PENDING":
            case "UNSHIPPED":
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm">
                        <Clock className="w-3 h-3" />
                        {normalized || "PENDING"}
                    </span>
                );
        }
    };

    const getPaymentBadge = (status: string) => {
        const normalized = (status || "").toUpperCase();
        switch (normalized) {
            case "PAID":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm">
                        <CheckCircle2 className="w-3 h-3" />
                        Paid
                    </span>
                );
            case "UNPAID":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-sm">
                        <XCircle className="w-3 h-3" />
                        Unpaid
                    </span>
                );
            case "REFUNDED":
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-sm">
                        <RotateCcw className="w-3 h-3" />
                        Refunded
                    </span>
                );
            case "PENDING":
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-300 border border-amber-500/20 shadow-sm">
                        <Clock className="w-3 h-3" />
                        Pending
                    </span>
                );
        }
    };

    const columns: TColumn<TOrder>[] = [
        {
            header: "Order Reference",
            accessor: (order) => {
                const firstProduct = order.products?.[0]?.variant?.product;
                const itemCount = order.totalQuantity || order.products?.length || 1;
                const displayOrderNo = order.orderNo || `#ORD-${order._id.slice(-6).toUpperCase()}`;

                return (
                    <div className="flex items-center gap-3 max-w-sm">
                        <div className="w-12 h-12 rounded-xl bg-slate-900/80 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden relative shadow-sm">
                            {firstProduct?.thumbnail ? (
                                <Image
                                    src={firstProduct.thumbnail}
                                    alt={firstProduct.title || "Product"}
                                    width={48}
                                    height={48}
                                    unoptimized
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full bg-amber-400/10 text-amber-400 flex items-center justify-center font-bold text-sm">
                                    <ShoppingBag className="w-5 h-5" />
                                </div>
                            )}
                        </div>
                        <div className="space-y-0.5">
                            <button
                                type="button"
                                onClick={() => handleView(order)}
                                className="font-extrabold text-sm text-white hover:text-amber-400 transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                            >
                                <span>{displayOrderNo}</span>
                            </button>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                                <Package className="w-3 h-3 text-amber-400/80 shrink-0" />
                                <span>{itemCount} {itemCount === 1 ? "item" : "items"}</span>
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Customer",
            accessor: (order) => {
                const customer =
                    typeof order.customer === "object" ? order.customer : null;
                const name = customer?.name || "Customer";
                const email = customer?.email || "No email linked";

                return (
                    <div className="space-y-0.5">
                        <div className="font-bold text-sm text-white flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                            <span>{name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate max-w-[150px]">{email}</span>
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Your Earnings",
            accessor: (order) => {
                const gross = Number(order.totalPrice || 0);
                const comm = Number(order.commission || 0);
                const netEarnings = Number(order.vendorAmount ?? (gross - comm));

                return (
                    <div className="space-y-0.5">
                        <div className="font-black text-sm text-emerald-400 flex items-center gap-0.5">
                            <DollarSign className="w-3.5 h-3.5 shrink-0" />
                            <span>{netEarnings.toFixed(2)}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">
                            Gross: ${gross.toFixed(2)}
                        </div>
                    </div>
                );
            },
        },
        {
            header: "Payment",
            accessor: (order) => getPaymentBadge(order.paymentStatus),
        },
        {
            header: "Fulfillment Status",
            accessor: (order) => getFulfillmentBadge(order.status),
        },
        {
            header: "Placed Date",
            accessor: (order) => {
                const dateStr = order.createdAt
                    ? new Date(order.createdAt).toLocaleDateString("en-US", {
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
            accessor: (order) => {
                const displayOrderNo = order.orderNo || `#ORD-${order._id.slice(-6).toUpperCase()}`;

                return (
                    <div className="flex items-center gap-2">
                        {/* Quick View Details */}
                        <button
                            onClick={() => handleView(order)}
                            title="View Order Details"
                            className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer"
                        >
                            <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Quick Edit Status */}
                        {onUpdateStatus && (
                            <button
                                onClick={() => handleOpenStatusEdit(order)}
                                title="Update Fulfillment Status"
                                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-amber-400/40 hover:bg-amber-400/10 text-slate-300 hover:text-amber-400 transition-all duration-200 cursor-pointer"
                            >
                                <Edit2 className="w-3.5 h-3.5" />
                            </button>
                        )}

                        {/* Refund Order */}
                        {onRefundOrder && canRefundOrder(order) && (
                            <button
                                onClick={() => onRefundOrder(order)}
                                title="Refund Order"
                                className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20 hover:border-purple-400/50 hover:bg-purple-500/20 text-purple-400 hover:text-purple-300 transition-all duration-200 cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                        )}

                        {/* Cancel Order */}
                        {onCancelOrder && (
                            <button
                                onClick={() => onCancelOrder(order._id, displayOrderNo)}
                                title="Cancel Order"
                                className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 hover:border-rose-400/50 hover:bg-rose-500/20 text-rose-400 transition-all duration-200 cursor-pointer"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                );
            },
        },
    ];

    const totalCount = meta?.total ?? orders.length;

    return (
        <div>
            <AZTable
                title="Store Orders"
                subtitle="Live merchant orders, packaging status, dispatch tracking, and net payout earnings."
                badgeText={totalCount}
                icon={<ShoppingBag className="w-5 h-5 text-amber-400" />}
                data={orders}
                columns={columns}
                keyExtractor={(order: TOrder) => order._id}
                isLoading={isLoading}
                isError={isError}
                errorMessage={
                    (error as any)?.data?.message || "Failed to load store orders."
                }
                onRetry={refetch}
                onRefresh={refetch}
                isRefreshing={isFetching}
                searchPlaceholder="Search orders by order #, customer, product..."
                emptyTitle="No Store Orders Found"
                emptyMessage="No merchant orders match your active filters or search criteria."
                emptyIcon={<ShoppingBag className="w-6 h-6 text-amber-400" />}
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

            {/* View Order Details Modal (powered by GET /orders/:id) */}
            <AZModal
                isOpen={Boolean(selectedOrder)}
                onClose={() => setSelectedOrder(null)}
                title={
                    <div className="flex flex-wrap items-center gap-2">
                        <span>Full Order Details</span>
                        {detailOrder && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-400 text-[10px] font-black uppercase tracking-wider font-mono">
                                {detailOrder.orderNo || `#ORD-${detailOrder._id.slice(-6).toUpperCase()}`}
                            </span>
                        )}
                        {(isSingleOrderLoading || isSingleOrderFetching) && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Syncing live data...
                            </span>
                        )}
                    </div>
                }
                description={
                    detailOrder?.createdAt
                        ? `Placed on ${formatOrderDate(detailOrder.createdAt, true)} • Order ID: ${detailOrder._id}`
                        : "Order summary and complete fulfillment breakdown"
                }
                icon={<ShoppingBag className="w-5 h-5 text-amber-400" />}
                size="lg"
            >
                {detailOrder && (() => {
                    const customerInfo =
                        typeof detailOrder.customer === "object" && detailOrder.customer !== null
                            ? (detailOrder.customer as TPopulatedCustomer)
                            : null;
                    const vendorInfo =
                        typeof detailOrder.vendor === "object" && detailOrder.vendor !== null
                            ? (detailOrder.vendor as TPopulatedActor)
                            : null;
                    const shippedByInfo =
                        detailOrder.tracking?.shippedBy &&
                        typeof detailOrder.tracking.shippedBy === "object"
                            ? (detailOrder.tracking.shippedBy as TPopulatedActor)
                            : null;
                    const grossTotal = Number(detailOrder.totalPrice || 0);
                    const taxAmount = Number(detailOrder.tax || 0);
                    const commissionAmount = Number(detailOrder.commission || 0);
                    const subtotalAmount = Math.max(0, +(grossTotal - taxAmount).toFixed(2));
                    const vendorNet = Number(
                        detailOrder.vendorAmount ?? grossTotal - commissionAmount
                    );
                    const isNegativeNet = vendorNet < 0;

                    return (
                        <div className="space-y-4 pt-1">
                            {/* Status Highlights */}
                            <div className="p-3.5 rounded-2xl bg-[#100722] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400 font-medium">Fulfillment Status:</span>
                                    {getFulfillmentBadge(detailOrder.status)}
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400 font-medium">Payment Status:</span>
                                    {getPaymentBadge(detailOrder.paymentStatus)}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                    Updated: {formatOrderDate(detailOrder.updatedAt, true)}
                                </div>
                            </div>

                            {/* Customer & Store Schedule Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                {/* Customer Info Card */}
                                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1.5">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                                        <User className="w-3 h-3" />
                                        Customer Contact Information
                                    </span>
                                    <div className="space-y-1.5 pt-1">
                                        <div>
                                            <span className="text-[11px] text-slate-400">Recipient Name:</span>
                                            <p className="font-bold text-white text-xs truncate">
                                                {customerInfo?.name || "Customer"}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-slate-400">Email Address:</span>
                                            <p className="text-[11px] text-slate-300 truncate flex items-center gap-1 font-medium">
                                                <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                                                {customerInfo?.email || "N/A"}
                                            </p>
                                        </div>
                                        {customerInfo?.phone && (
                                            <div>
                                                <span className="text-[11px] text-slate-400">Phone:</span>
                                                <p className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                                                    <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                                                    {customerInfo.phone}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Schedule & Fulfillment Windows */}
                                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1.5">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        Fulfillment & Delivery Schedule
                                    </span>
                                    <div className="space-y-1.5 pt-1">
                                        {vendorInfo?.name && (
                                            <div>
                                                <span className="text-[11px] text-slate-400">Store:</span>
                                                <p className="font-semibold text-white flex items-center gap-1">
                                                    <Store className="w-3 h-3 text-amber-400 shrink-0" />
                                                    <span>{vendorInfo.name}</span>
                                                </p>
                                            </div>
                                        )}
                                        <div>
                                            <span className="text-[11px] text-slate-400">Expected Ship Window:</span>
                                            <p className="text-[11px] text-slate-200 font-medium">
                                                {detailOrder.shippedDate?.from
                                                    ? `${formatOrderDate(detailOrder.shippedDate.from)} — ${formatOrderDate(detailOrder.shippedDate.to)}`
                                                    : "N/A"}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-slate-400">Expected Delivery Window:</span>
                                            <p className="text-[11px] text-slate-200 font-medium">
                                                {detailOrder.deliveryDate?.from
                                                    ? `${formatOrderDate(detailOrder.deliveryDate.from)} — ${formatOrderDate(detailOrder.deliveryDate.to)}`
                                                    : "N/A"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Ordered Items List */}
                            <div className="space-y-2">
                                <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                        <Package className="w-3.5 h-3.5 text-amber-400" />
                                        <span>Ordered Products ({detailOrder.products?.length || 0})</span>
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                        Total Units: {detailOrder.totalQuantity || 1}
                                    </span>
                                </div>

                                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                                    {detailOrder.products?.map((item, idx) => {
                                        const variant = item.variant as TPopulatedVariant | undefined;
                                        const prod = variant?.product;
                                        const price = Number(item.price ?? variant?.price ?? 0);
                                        const qty = Number(item.quantity || 1);
                                        const attrLabel = Array.isArray(variant?.attributes)
                                            ? variant.attributes
                                                  .filter((a) => a?.value)
                                                  .map((a) => (a.type ? `${a.type}: ${a.value}` : a.value))
                                                  .join(" • ")
                                            : "";

                                        return (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-900/60 border border-white/10"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-10 h-10 rounded-lg bg-slate-950 border border-white/15 flex items-center justify-center shrink-0 overflow-hidden relative">
                                                        {prod?.thumbnail ? (
                                                            <Image
                                                                src={prod.thumbnail}
                                                                alt={prod.title || "Item"}
                                                                width={40}
                                                                height={40}
                                                                unoptimized
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <Package className="w-4 h-4 text-amber-400" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 space-y-0.5">
                                                        <p className="text-xs font-bold text-white truncate max-w-xs">
                                                            {prod?.title || "Product"}
                                                        </p>
                                                        <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2">
                                                            <span>${price.toFixed(2)} × {qty}</span>
                                                            {variant?.sku && (
                                                                <span className="font-mono text-[10px] text-slate-500">
                                                                    SKU: {variant.sku}
                                                                </span>
                                                            )}
                                                            {attrLabel && (
                                                                <span className="text-[10px] text-amber-300/80">
                                                                    {attrLabel}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-black text-amber-400 shrink-0">
                                                    ${(price * qty).toFixed(2)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Tracking Information (if available) */}
                            {detailOrder.tracking && (
                                <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-xs space-y-2">
                                    <span className="text-sky-400 font-bold flex items-center gap-1.5">
                                        <Truck className="w-3.5 h-3.5" />
                                        Courier Logistics & Tracking
                                    </span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-200">
                                        <div>
                                            <span className="text-[11px] text-slate-400">Carrier: </span>
                                            <strong>{detailOrder.tracking.courierName || "Standard"}</strong>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-slate-400">Tracking #: </span>
                                            <strong className="font-mono text-sky-300">
                                                {detailOrder.tracking.trackingNumber || "N/A"}
                                            </strong>
                                        </div>
                                        {shippedByInfo?.name && (
                                            <div>
                                                <span className="text-[11px] text-slate-400">Dispatched By: </span>
                                                <span>
                                                    {shippedByInfo.name}
                                                    {shippedByInfo.email ? ` (${shippedByInfo.email})` : ""}
                                                </span>
                                            </div>
                                        )}
                                        {detailOrder.tracking.shippedAt && (
                                            <div>
                                                <span className="text-[11px] text-slate-400">Shipped At: </span>
                                                <span>{formatOrderDate(detailOrder.tracking.shippedAt, true)}</span>
                                            </div>
                                        )}
                                        {detailOrder.tracking.estimatedDelivery && (
                                            <div>
                                                <span className="text-[11px] text-slate-400">Est. Delivery: </span>
                                                <span>{formatOrderDate(detailOrder.tracking.estimatedDelivery)}</span>
                                            </div>
                                        )}
                                        {detailOrder.tracking.deliveredAt && (
                                            <div>
                                                <span className="text-[11px] text-slate-400">Delivered At: </span>
                                                <span className="text-emerald-400 font-bold">
                                                    {formatOrderDate(detailOrder.tracking.deliveredAt, true)}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    {detailOrder.tracking.notes && (
                                        <div className="text-[11px] text-slate-300 pt-1 border-t border-sky-500/15">
                                            <strong>Dispatch Notes:</strong> {detailOrder.tracking.notes}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Financial Breakdown */}
                            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-slate-900/80 to-slate-900/90 border border-emerald-500/30 space-y-1.5 text-xs">
                                <div className="flex items-center justify-between text-slate-300">
                                    <span>Items Subtotal:</span>
                                    <span>${subtotalAmount.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-400">
                                    <span>Tax:</span>
                                    <span>${taxAmount.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between font-bold text-slate-200">
                                    <span>Order Gross Total:</span>
                                    <span>${grossTotal.toFixed(2)}</span>
                                </div>
                                <div className="flex items-center justify-between text-slate-400">
                                    <span>Platform Fee / Commission:</span>
                                    <span>-${commissionAmount.toFixed(2)}</span>
                                </div>
                                <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-sm">
                                    <span className="font-extrabold text-white flex items-center gap-1">
                                        <DollarSign
                                            className={`w-4 h-4 ${
                                                isNegativeNet ? "text-rose-400" : "text-emerald-400"
                                            }`}
                                        />
                                        Net Vendor Payout:
                                    </span>
                                    <span
                                        className={`font-black text-base ${
                                            isNegativeNet ? "text-rose-400" : "text-emerald-400"
                                        }`}
                                    >
                                        {isNegativeNet
                                            ? `-$${Math.abs(vendorNet).toFixed(2)}`
                                            : `$${vendorNet.toFixed(2)}`}
                                    </span>
                                </div>
                            </div>

                            <OrderRefundDetailsCard order={detailOrder} />

                            {/* Footer */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                                <div className="flex flex-wrap items-center gap-2">
                                    {detailOrder.invoiceUrl && detailOrder.invoiceUrl.trim() && (
                                        <a
                                            href={detailOrder.invoiceUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            download
                                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 transition-all inline-flex items-center gap-1.5"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            <span>Download Invoice</span>
                                        </a>
                                    )}
                                    {onRefundOrder && canRefundOrder(detailOrder) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedOrder(null);
                                                onRefundOrder(detailOrder);
                                            }}
                                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-purple-300 hover:text-white bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 transition-all cursor-pointer inline-flex items-center gap-1.5"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            <span>Refund Order</span>
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => refetchSingleOrder()}
                                        disabled={isSingleOrderFetching}
                                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-amber-300 hover:text-slate-950 bg-amber-400/10 hover:bg-amber-400 border border-amber-400/25 transition-all cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                                    >
                                        <RefreshCw
                                            className={`w-3.5 h-3.5 ${
                                                isSingleOrderFetching ? "animate-spin" : ""
                                            }`}
                                        />
                                        <span>Refresh</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedOrder(null)}
                                        className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
                                    >
                                        Close Details
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })()}
            </AZModal>

            {/* Quick Status Update Modal */}
            <AZModal
                isOpen={Boolean(statusEditOrder)}
                onClose={() => setStatusEditOrder(null)}
                title={
                    <div className="flex items-center gap-2">
                        <span>Update Order Status</span>
                        {statusEditOrder && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-400 text-[10px] font-black uppercase tracking-wider font-mono">
                                {statusEditOrder.orderNo || `#ORD-${statusEditOrder._id.slice(-6).toUpperCase()}`}
                            </span>
                        )}
                    </div>
                }
                description="Change order fulfillment status in the delivery pipeline"
                icon={<Edit2 className="w-5 h-5 text-amber-400" />}
                size="md"
            >
                {statusEditOrder && (
                    <div className="space-y-4 pt-1">
                        <AZSelect
                            name="newStatusSelect"
                            label="Fulfillment Status"
                            placeholder="Select status..."
                            options={statusOptions}
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value)}
                        />

                        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 border-t border-white/10">
                            <button
                                type="button"
                                onClick={() => setStatusEditOrder(null)}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleSaveStatus}
                                disabled={!newStatus || newStatus === statusEditOrder.status}
                                className="px-5 py-2 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 border border-amber-400/40 shadow-lg shadow-amber-400/20 transition-all cursor-pointer disabled:opacity-50"
                            >
                                Save Status
                            </button>
                        </div>
                    </div>
                )}
            </AZModal>
        </div>
    );
};

export default VendorOrdersTable;
