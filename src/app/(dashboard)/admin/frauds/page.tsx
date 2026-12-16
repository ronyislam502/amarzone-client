import FraudsBread from "@/components/ui/dashboard/admin/fraud/FraudsBread";
import FraudsData from "@/components/ui/dashboard/admin/fraud/FraudsData";
import FraudsHeader from "@/components/ui/dashboard/admin/fraud/FraudsHeader";

const AdminFraudsPage = () => {
    return (
        <div>
            <FraudsBread />
            <FraudsHeader />
            <FraudsData />
        </div>
    );
};

export default AdminFraudsPage;
