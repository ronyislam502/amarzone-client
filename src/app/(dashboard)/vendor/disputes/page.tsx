import DisputeBread from "@/components/ui/dashboard/admin/dispute/DisputeBread";
import DisputeData from "@/components/ui/dashboard/admin/dispute/DisputeData";
import DisputeHeader from "@/components/ui/dashboard/admin/dispute/DisputeHeader";

const VendorDisputesPage = () => {
    return (
        <div>
            <DisputeBread audience="vendor" />
            <DisputeHeader audience="vendor" />
            <DisputeData audience="vendor" />
        </div>
    );
};

export default VendorDisputesPage;
