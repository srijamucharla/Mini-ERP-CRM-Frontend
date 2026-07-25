import { useCallback, useEffect, useMemo, useState } from "react";
import axios, { AxiosError } from "axios";
import {
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiBox,
  FiSearch,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";

type InventoryTransaction = {
  id: number;
  product_id: number;
  transaction_type: "STOCK_IN" | "STOCK_OUT";
  quantity: number;
  remarks?: string;
  created_at?: string;
};

type ErrorResponse = {
  message?: string;
};

const INVENTORY_API = "http://localhost:4000/api/inventory/transactions";

function Inventory() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);

  const [productId, setProductId] = useState("");
  const [transactionType, setTransactionType] = useState<
    "STOCK_IN" | "STOCK_OUT"
  >("STOCK_IN");
  const [quantity, setQuantity] = useState("");
  const [remarks, setRemarks] = useState("");

  const [searchText, setSearchText] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  const showSuccessMessage = (text: string) => {
    setMessage(text);
    setMessageType("success");
  };

  const showErrorMessage = (text: string) => {
    setMessage(text);
    setMessageType("error");
  };

  const fetchTransactions = useCallback(async () => {
    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    try {
      const response = await axios.get<InventoryTransaction[]>(INVENTORY_API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setTransactions(response.data);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Load inventory error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }

      showErrorMessage(
        axiosError.response?.data?.message ||
          "Failed to load inventory transactions",
      );
    }
  }, [navigate, token]);

  useEffect(() => {
    void fetchTransactions();
  }, [fetchTransactions]);

  const filteredTransactions = useMemo(() => {
    const value = searchText.trim().toLowerCase();

    if (!value) {
      return transactions;
    }

    return transactions.filter((transaction) => {
      return (
        String(transaction.id).includes(value) ||
        String(transaction.product_id).includes(value) ||
        transaction.transaction_type.toLowerCase().includes(value) ||
        (transaction.remarks || "").toLowerCase().includes(value)
      );
    });
  }, [transactions, searchText]);

  const clearForm = () => {
    setProductId("");
    setTransactionType("STOCK_IN");
    setQuantity("");
    setRemarks("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    const numericProductId = Number(productId);
    const numericQuantity = Number(quantity);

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
      const response = await axios.post<InventoryTransaction>(
        INVENTORY_API,
        {
          product_id: numericProductId,
          transaction_type: transactionType,
          quantity: numericQuantity,
          remarks: remarks.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      setTransactions((previousTransactions) => [
        response.data,
        ...previousTransactions,
      ]);

      clearForm();

      showSuccessMessage(
        transactionType === "STOCK_IN"
          ? "Stock added successfully."
          : "Stock removed successfully.",
      );

      await fetchTransactions();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Inventory transaction error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        showErrorMessage("Login expired. Please log in again.");
      } else if (axiosError.response?.status === 403) {
        showErrorMessage("You do not have permission to update inventory.");
      } else {
        showErrorMessage(
          axiosError.response?.data?.message || "Failed to update inventory",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout
      pageTitle="Inventory Management"
      pageDescription="Manage stock-in and stock-out transactions"
    >
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>Stock Transaction</h2>
            <p>Add or remove product stock from inventory.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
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
              <label htmlFor="transactionType">Transaction Type</label>

              <select
                id="transactionType"
                value={transactionType}
                onChange={(event) =>
                  setTransactionType(
                    event.target.value as "STOCK_IN" | "STOCK_OUT",
                  )
                }
              >
                <option value="STOCK_IN">Stock In</option>
                <option value="STOCK_OUT">Stock Out</option>
              </select>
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

            <div className="form-group">
              <label htmlFor="remarks">Remarks</label>

              <input
                id="remarks"
                type="text"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                placeholder="Enter remarks"
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="primary-button" type="submit" disabled={loading}>
              {loading
                ? "Processing..."
                : transactionType === "STOCK_IN"
                  ? "Add Stock"
                  : "Remove Stock"}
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
        <div className="customer-list-header">
          <div>
            <h2>Transaction History</h2>
            <p>
              {filteredTransactions.length} transaction
              {filteredTransactions.length === 1 ? "" : "s"} found
            </p>
          </div>

          <div className="search-box">
            <FiSearch />

            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search transactions..."
            />
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="empty-state">
            <FiBox size={34} />

            <h3>No transactions found</h3>

            <p>Create a stock transaction or change your search text.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product ID</th>
                  <th>Transaction Type</th>
                  <th>Quantity</th>
                  <th>Remarks</th>
                  <th>Created At</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>#{transaction.id}</td>

                    <td>#{transaction.product_id}</td>

                    <td>
                      <span
                        className={
                          transaction.transaction_type === "STOCK_IN"
                            ? "transaction-badge transaction-in"
                            : "transaction-badge transaction-out"
                        }
                      >
                        {transaction.transaction_type === "STOCK_IN" ? (
                          <FiArrowDownCircle />
                        ) : (
                          <FiArrowUpCircle />
                        )}

                        {transaction.transaction_type === "STOCK_IN"
                          ? "Stock In"
                          : "Stock Out"}
                      </span>
                    </td>

                    <td>
                      <strong>{transaction.quantity}</strong>
                    </td>

                    <td>{transaction.remarks || "-"}</td>

                    <td>
                      {transaction.created_at
                        ? new Date(transaction.created_at).toLocaleString()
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

export default Inventory;
