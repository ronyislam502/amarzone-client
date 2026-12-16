'use client';

import AZStats, { TAZStat } from "@/components/shared/AZStats";
import { useAllFraudAlertsQuery } from "@/redux/features/fraud/fraudApi";
import { FRAUD_STATUS, TFraud } from "@/types/fraud";
import { TMeta } from "@/types/global";
import {
    AlertTriangle,
    CheckCircle2,
    Flame,
    ShieldAlert,
} from "lucide-react";

export interface FraudsStatsProps {
    alerts?: TFraud[];
    isLoading?: boolean;
    meta?: TMeta;
}

const FraudsStats = ({
    alerts: initialAlerts,
    isLoading: propIsLoading,
    meta: propMeta,
}: FraudsStatsProps = {}) => {
    const shouldSkip = Boolean(
        initialAlerts !== undefined && propIsLoading !== undefined
    );
    const { data: alertsRes, isLoading: queryLoading } = useAllFraudAlertsQuery(
        {},
        { skip: shouldSkip }
    );

    const isLoading = propIsLoading !== undefined ? propIsLoading : queryLoading;
    const alerts: TFraud[] = initialAlerts ?? alertsRes?.data ?? [];
    const meta = propMeta || alertsRes?.meta;

    const totalAlerts = meta?.total ?? alerts.length;
    const activeFlags = alerts.filter(
        (a) =>
            !a.isResolved &&
            (a.status === FRAUD_STATUS.PENDING ||
                a.status === FRAUD_STATUS.INVESTIGATING ||
                a.status === FRAUD_STATUS.CONFIRMED)
    ).length;
    const highRiskCount = alerts.filter(
        (a) => a.status === FRAUD_STATUS.CONFIRMED || (a.score || 0) >= 80
    ).length;
    const resolvedCount = alerts.filter(
        (a) =>
            a.isResolved ||
            a.status === FRAUD_STATUS.SAFE ||
            a.status === FRAUD_STATUS.CLEARED
    ).length;

    const stats: TAZStat[] = [
        {
            label: "Total Fraud Alerts",
            value: isLoading ? "—" : totalAlerts,
            description: "Recorded risk evaluations",
            descriptionIcon: <span className="text-rose-400">●</span>,
            icon: <ShieldAlert className="w-6 h-6" />,
            lineColor: "via-rose-500/60",
            glowColor: "from-rose-500/20",
            valueColor: "text-rose-400",
            iconWrapperColor: "bg-rose-500/10",
            iconBorderColor: "border-rose-500/20",
            iconColor: "text-rose-400",
        },
        {
            label: "Active Flagged",
            value: isLoading ? "—" : activeFlags,
            description: "Pending or investigating",
            descriptionIcon: <span>●</span>,
            icon: <AlertTriangle className="w-6 h-6" />,
            lineColor: "via-amber-400/60",
            glowColor: "from-amber-500/20",
            valueColor: "text-amber-400",
            iconWrapperColor: "bg-amber-500/10",
            iconBorderColor: "border-amber-500/20",
            iconColor: "text-amber-400",
        },
        {
            label: "Critical / Confirmed",
            value: isLoading ? "—" : highRiskCount,
            description: "Score ≥ 80 or confirmed",
            descriptionIcon: <span>●</span>,
            icon: <Flame className="w-6 h-6" />,
            lineColor: "via-orange-400/60",
            glowColor: "from-orange-500/20",
            valueColor: "text-orange-400",
            iconWrapperColor: "bg-orange-500/10",
            iconBorderColor: "border-orange-500/20",
            iconColor: "text-orange-400",
        },
        {
            label: "Cleared / Resolved",
            value: isLoading ? "—" : resolvedCount,
            description: "Safe or moderator cleared",
            descriptionIcon: <span>●</span>,
            icon: <CheckCircle2 className="w-6 h-6" />,
            lineColor: "via-emerald-400/60",
            glowColor: "from-emerald-500/20",
            valueColor: "text-emerald-400",
            iconWrapperColor: "bg-emerald-500/10",
            iconBorderColor: "border-emerald-500/20",
            iconColor: "text-emerald-400",
        },
    ];

    return <AZStats stats={stats} />;
};

export default FraudsStats;
