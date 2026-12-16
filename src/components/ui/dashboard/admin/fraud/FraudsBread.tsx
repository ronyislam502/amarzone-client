import AZBread from "@/components/shared/AZBread";
import { ShieldAlert } from "lucide-react";

const FraudsBread = () => {
    return (
        <AZBread
            title="Fraud Monitoring"
            parentHref="/admin"
            parentLabel="Dashboard"
            icon={<ShieldAlert className="w-3.5 h-3.5 text-rose-400" />}
            hoverColor="hover:text-rose-400"
        />
    );
};

export default FraudsBread;
