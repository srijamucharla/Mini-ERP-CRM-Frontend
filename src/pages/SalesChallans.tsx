import { useCallback, useEffect, useMemo, useState } from "react";
import axios, { AxiosError } from "axios";
import { FiFileText, FiSearch } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";

type SalesChallan = {
  id: number;
  customer_id: number;
  challan_date?: string;
  total_amount: number;
  status?: string;
  created_at?: string;
};

type CreateChallanResponse = {
  message: string;
  challan: SalesChallan;
};

type ErrorResponse = {
  message?: string;
};

const SALES_CHALLAN_API = "http://localhost:4000/api/sales-challans";

function SalesChallans() {
  const navigate = useNavigate();

  const [challans, setChallans] = useState<SalesChallan[]>([]);

  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");

  const [searchId, setSearchId] = useState("");
  const [tableSearch, setTableSearch] = useState("");

  const [selectedChallan, setSelectedChallan] = useState<SalesChallan | null>(
    null,
  );

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );

  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const token = localStorage.getItem("token");

  const showSuccessMessage = (text: string) => {
    setMessage(text);
    setMessageType("success");
  };

  const showErrorMessage = (text: string) => {
    setMessage(text);
    setMessageType("error");
  };

  const fetchChallans = useCallback(async () => {
    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    try {
      const response = await axios.get<SalesChallan[]>(SALES_CHALLAN_API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setChallans(response.data);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Load sales challans error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }

      showErrorMessage(
        axiosError.response?.data?.message || "Failed to load sales challans",
      );
    }
  }, [navigate, token]);

  useEffect(() => {
    void fetchChallans();
  }, [fetchChallans]);

  const filteredChallans = useMemo(() => {
    const value = tableSearch.trim().toLowerCase();

    if (!value) {
      return challans;
    }

    return challans.filter((challan) => {
      return (
        String(challan.id).includes(value) ||
        String(challan.customer_id).includes(value) ||
        String(challan.total_amount).includes(value) ||
        (challan.status || "").toLowerCase().includes(value)
      );
    });
  }, [challans, tableSearch]);

  const clearForm = () => {
    setCustomerId("");
    setProductId("");
    setQuantity("");
  };

  const createChallan = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    const numericCustomerId = Number(customerId);
    const numericProductId = Number(productId);
    const numericQuantity = Number(quantity);

    if (
      Number.isNaN(numericCustomerId) ||
      numericCustomerId <= 0 ||
      !Number.isInteger(numericCustomerId)
    ) {
      showErrorMessage("Enter a valid customer ID.");
      return;
    }

    if (
      Number.isNaN(numericProductId) ||
      numericProductId <= 0 ||
      !Number.isInteger(numericProductId)
    ) {
      showErrorMessage("Enter a valid product ID.");
      return;
    }

    if (
      Number.isNaN(numericQuantity) ||
      numericQuantity <= 0 ||
      !Number.isInteger(numericQuantity)
    ) {
      showErrorMessage("Enter a valid quantity.");
      return;
    }

    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post<CreateChallanResponse>(
        SALES_CHALLAN_API,
        {
          customer_id: numericCustomerId,
          items: [
            {
              product_id: numericProductId,
              quantity: numericQuantity,
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      setChallans((previousChallans) => [
        response.data.challan,
        ...previousChallans,
      ]);

      clearForm();

      showSuccessMessage(
        response.data.message || "Sales challan created successfully.",
      );
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Create sales challan error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        showErrorMessage("Login expired. Please log in again.");
      } else if (axiosError.response?.status === 403) {
        showErrorMessage(
          "You do not have permission to create sales challans.",
        );
      } else {
        showErrorMessage(
          axiosError.response?.data?.message ||
            "Failed to create sales challan",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const searchChallan = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    const numericSearchId = Number(searchId);

    if (
      Number.isNaN(numericSearchId) ||
      numericSearchId <= 0 ||
      !Number.isInteger(numericSearchId)
    ) {
      showErrorMessage("Enter a valid challan ID.");
      return;
    }

    setSearchLoading(true);
    setSelectedChallan(null);

    try {
      const response = await axios.get<SalesChallan>(
        `${SALES_CHALLAN_API}/${numericSearchId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setSelectedChallan(response.data);
      showSuccessMessage("Sales challan found.");
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Search sales challan error:", axiosError.response?.data);

      setSelectedChallan(null);

      showErrorMessage(
        axiosError.response?.data?.message || "Sales challan not found",
      );
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <Layout
      pageTitle="Sales Challan Management"
      pageDescription="Create and view customer sales challans"
    >
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Create Sales Challan</h2>
            <p>Enter customer, product, quantity, and payment details below.</p>
          </div>
        </div>

        <form onSubmit={createChallan}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="customerId">Customer ID</label>

              <input
                id="customerId"
                type="number"
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                placeholder="Enter customer ID"
                min="1"
                step="1"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="productId">Product ID</label>

              <input
                id="productId"
                type="number"
                value={productId}
                onChange={(event) => setProductId(event.target.value)}
                placeholder="Enter product ID"
                min="1"
                step="1"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="quantity">Quantity</label>

              <input
                id="quantity"
                type="number"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="Enter quantity"
                min="1"
                step="1"
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Sales Challan"}
            </button>
          </div>
        </form>

        {message && (
          <div
            className={`status-message ${
              messageType === "success" ? "success-message" : "error-message"
            }`}
          >
            {message}
          </div>
        )}
      </div>

      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Search Challan</h2>
            <p>Find one challan using its ID.</p>
          </div>
        </div>

        <form className="challan-search-form" onSubmit={searchChallan}>
          <div className="form-group">
            <label htmlFor="searchChallanId">Challan ID</label>

            <input
              id="searchChallanId"
              type="number"
              value={searchId}
              onChange={(event) => setSearchId(event.target.value)}
              placeholder="Enter challan ID"
              min="1"
              step="1"
              required
            />
          </div>

          <button
            className="primary-button"
            type="submit"
            disabled={searchLoading}
          >
            <FiSearch />

            {searchLoading ? "Searching..." : "Search"}
          </button>
        </form>

        {selectedChallan && (
          <div className="challan-details">
            <div>
              <span>Challan ID</span>
              <strong>#{selectedChallan.id}</strong>
            </div>

            <div>
              <span>Customer ID</span>
              <strong>#{selectedChallan.customer_id}</strong>
            </div>

            <div>
              <span>Total Amount</span>
              <strong>
                ₹{Number(selectedChallan.total_amount).toFixed(2)}
              </strong>
            </div>

            <div>
              <span>Status</span>
              <strong>{selectedChallan.status || "-"}</strong>
            </div>

            <div>
              <span>Challan Date</span>
              <strong>
                {selectedChallan.challan_date
                  ? new Date(selectedChallan.challan_date).toLocaleString()
                  : "-"}
              </strong>
            </div>
          </div>
        )}
      </div>

      <div className="content-card">
        <div className="customer-list-header">
          <div>
            <h2>Sales Challan List</h2>

            <p>
              {filteredChallans.length} challan
              {filteredChallans.length === 1 ? "" : "s"} found
            </p>
          </div>

          <div className="search-box">
            <FiSearch />

            <input
              type="search"
              value={tableSearch}
              onChange={(event) => setTableSearch(event.target.value)}
              placeholder="Search challans..."
            />
          </div>
        </div>

        {filteredChallans.length === 0 ? (
          <div className="empty-state">
            <FiFileText size={34} />

            <h3>No sales challans found</h3>

            <p>Create a sales challan or change your search.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer ID</th>
                  <th>Total Amount</th>
                  <th>Status</th>
                  <th>Challan Date</th>
                  <th>Created At</th>
                </tr>
              </thead>

              <tbody>
                {filteredChallans.map((challan) => (
                  <tr key={challan.id}>
                    <td>#{challan.id}</td>

                    <td>#{challan.customer_id}</td>

                    <td>
                      <strong>
                        ₹{Number(challan.total_amount).toFixed(2)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`challan-status ${
                          challan.status === "COMPLETED"
                            ? "challan-completed"
                            : challan.status === "CANCELLED"
                              ? "challan-cancelled"
                              : "challan-pending"
                        }`}
                      >
                        {challan.status || "PENDING"}
                      </span>
                    </td>

                    <td>
                      {challan.challan_date
                        ? new Date(challan.challan_date).toLocaleString()
                        : "-"}
                    </td>

                    <td>
                      {challan.created_at
                        ? new Date(challan.created_at).toLocaleString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default SalesChallans;
