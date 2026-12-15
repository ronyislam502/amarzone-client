import AZHeader from "@/components/shared/AZHeader";
import { TDisputeAudience } from "@/types/dispute";
import { ShieldAlert } from "lucide-react";

const headerConfig: Record<
    TDisputeAudience,
    {
        badgeLabel: string;
        statusLabel: string;
        title: string;
        highlightTitle: string;
        description: string;
    }
> = {
    admin: {
        badgeLabel: "Escrow & SLA Protection",
        statusLabel: "Live Case Arbitration",
        title: "Order Disputes &",
        highlightTitle: "Arbitration Console",
        description:
            "Mediate customer-vendor conflicts, review evidence submissions, track SLA resolution timeframes, and issue binding arbitration rulings.",
    },
    customer: {
        badgeLabel: "Buyer Protection",
        statusLabel: "Active Claim Center",
        title: "My Order Disputes &",
        highlightTitle: "Refund Claims",
        description:
            "Submit new order disputes, monitor mediation progress, review attached evidence, and track official refund or arbitration decisions.",
    },
    vendor: {
        badgeLabel: "Merchant Governance",
        statusLabel: "Store Mediation Log",
        title: "Store Order Disputes &",
        highlightTitle: "Claim History",
        description:
            "Inspect customer disputes filed on delivered orders, review claim statements and evidence, and track finalized admin arbitration decisions.",
    },
};

const DisputeHeader = ({ audience = "admin" }: { audience?: TDisputeAudience }) => {
    const config = headerConfig[audience];

    return (
        <AZHeader
            badgeLabel={config.badgeLabel}
            badgeIcon={<ShieldAlert className="w-3.5 h-3.5" />}
            statusLabel={config.statusLabel}
            title={config.title}
            highlightTitle={config.highlightTitle}
            description={config.description}
        />
    );
};

export default DisputeHeader;
