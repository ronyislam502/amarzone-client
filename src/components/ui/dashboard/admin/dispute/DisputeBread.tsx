import AZBread from "@/components/shared/AZBread";
import { TDisputeAudience } from "@/types/dispute";
import { ShieldAlert } from "lucide-react";

const breadConfig: Record<TDisputeAudience, { title: string; parentHref: string }> = {
    admin: {
        title: "Dispute Mediation",
        parentHref: "/admin",
    },
    customer: {
        title: "Disputes & Claims",
        parentHref: "/customer",
    },
    vendor: {
        title: "Store Disputes",
        parentHref: "/vendor",
    },
};

const DisputeBread = ({ audience = "admin" }: { audience?: TDisputeAudience }) => {
    const config = breadConfig[audience];

    return (
        <AZBread
            title={config.title}
            parentHref={config.parentHref}
            parentLabel="Dashboard"
            icon={<ShieldAlert className="w-3.5 h-3.5 text-error" />}
            hoverColor="hover:text-error"
        />
    );
};

export default DisputeBread;
