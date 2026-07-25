import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";
import {
  FaUsers,
  FaBoxOpen,
  FaWarehouse,
  FaFileInvoiceDollar,
} from "react-icons/fa";

function Dashboard() {
  const navigate = useNavigate();

  return (
    <Layout pageTitle="Dashboard">
      {/* Welcome Card */}
      <div className="content-card">
        <h2>Welcome to ERP CRM Operations Portal</h2>
        <p>
          Manage customers, products, inventory, and sales challans from one
          place using the menu on the left.
        </p>
      </div>

      {/* Dashboard Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px,1fr))",
          gap: "20px",
          marginBottom: "30px",
        }}
      >
        <div
          className="content-card"
          style={{ cursor: "pointer", textAlign: "center" }}
          onClick={() => navigate("/customers")}
        >
          <FaUsers size={45} color="#2563eb" />
          <h3 style={{ marginTop: "15px" }}>Customers</h3>
          <p>Manage customer details</p>
        </div>

        <div
          className="content-card"
          style={{ cursor: "pointer", textAlign: "center" }}
          onClick={() => navigate("/products")}
        >
          <FaBoxOpen size={45} color="#16a34a" />
          <h3 style={{ marginTop: "15px" }}>Products</h3>
          <p>Manage all products</p>
        </div>

        <div
          className="content-card"
          style={{ cursor: "pointer", textAlign: "center" }}
          onClick={() => navigate("/inventory")}
        >
          <FaWarehouse size={45} color="#f59e0b" />
          <h3 style={{ marginTop: "15px" }}>Inventory</h3>
          <p>Track stock transactions</p>
        </div>

        <div
          className="content-card"
          style={{ cursor: "pointer", textAlign: "center" }}
          onClick={() => navigate("/sales-challans")}
        >
          <FaFileInvoiceDollar size={45} color="#dc2626" />
          <h3 style={{ marginTop: "15px" }}>Sales Challans</h3>
          <p>Create and manage challans</p>
        </div>
      </div>
    </Layout>
  );
}

export default Dashboard;
