import AZHeader from "@/components/shared/AZHeader";
import { ShieldAlert } from "lucide-react";

const FraudsHeader = () => {
    return (
        <AZHeader
            badgeLabel="Marketplace Trust & Safety"
            badgeIcon={<ShieldAlert className="w-3.5 h-3.5" />}
            statusLabel="Active Risk Audit"
            title="Fraud Alerts &"
            highlightTitle="Risk Governance"
            description="Review automated fraud risk flags, inspect full per-user alert histories, document moderator findings, and update investigation statuses."
        />
    );
};

export default FraudsHeader;
