import DisputeBread from "@/components/ui/dashboard/admin/dispute/DisputeBread";
import DisputeData from "@/components/ui/dashboard/admin/dispute/DisputeData";
import DisputeHeader from "@/components/ui/dashboard/admin/dispute/DisputeHeader";

const CustomerDisputesPage = () => {
    return (
        <div>
            <DisputeBread audience="customer" />
            <DisputeHeader audience="customer" />
            <DisputeData audience="customer" />
        </div>
    );
};

export default CustomerDisputesPage;
