import { useCallback, useEffect, useMemo, useState } from "react";
import axios, { AxiosError } from "axios";
import { FaEdit, FaSearch, FaTrash } from "react-icons/fa";

import Layout from "../components/Layout";

type Customer = {
  id: number;
  customer_name: string;
  email?: string;
  phone?: string;
  address?: string;
  created_at?: string;
};

type ErrorResponse = {
  message?: string;
};

const CUSTOMER_API = "http://localhost:4000/api/customers";

function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [editingCustomerId, setEditingCustomerId] = useState<number | null>(
    null,
  );

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success",
  );
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const token = localStorage.getItem("token");

  const showMessage = (text: string, type: "success" | "error" = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const fetchCustomers = useCallback(async () => {
    if (!token) {
      showMessage("Please log in again.", "error");
      return;
    }

    try {
      const response = await axios.get<Customer[]>(CUSTOMER_API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setCustomers(response.data);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Load customers error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/";
        return;
      }

      showMessage(
        axiosError.response?.data?.message || "Failed to load customers",
        "error",
      );
    }
  }, [token]);

  useEffect(() => {
    void fetchCustomers();
  }, [fetchCustomers]);

  const clearForm = () => {
    setCustomerName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setEditingCustomerId(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      showMessage("Please log in again.", "error");
      return;
    }

    setMessage("");
    setLoading(true);

    const customerData = {
      customer_name: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
    };

    try {
      if (editingCustomerId === null) {
        const response = await axios.post<Customer>(
          CUSTOMER_API,
          customerData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        setCustomers((previousCustomers) => [
          ...previousCustomers,
          response.data,
        ]);

        showMessage("Customer added successfully.");
      } else {
        const response = await axios.put<Customer>(
          `${CUSTOMER_API}/${editingCustomerId}`,
          customerData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        setCustomers((previousCustomers) =>
          previousCustomers.map((customer) =>
            customer.id === editingCustomerId ? response.data : customer,
          ),
        );

        showMessage("Customer updated successfully.");
      }

      clearForm();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Save customer error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        showMessage("Login expired. Please log in again.", "error");
      } else if (axiosError.response?.status === 403) {
        showMessage("You do not have permission to save customers.", "error");
      } else {
        showMessage(
          axiosError.response?.data?.message || "Failed to save customer",
          "error",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const editCustomer = (customer: Customer) => {
    setEditingCustomerId(customer.id);
    setCustomerName(customer.customer_name);
    setEmail(customer.email || "");
    setPhone(customer.phone || "");
    setAddress(customer.address || "");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const cancelEdit = () => {
    clearForm();
    showMessage("Edit cancelled.");
  };

  const deleteCustomer = async (customerId: number) => {
    if (!token) {
      showMessage("Please log in again.", "error");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?",
    );

    if (!confirmed) {
      return;
    }

    try {
      await axios.delete(`${CUSTOMER_API}/${customerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setCustomers((previousCustomers) =>
        previousCustomers.filter((customer) => customer.id !== customerId),
      );

      if (editingCustomerId === customerId) {
        clearForm();
      }

      showMessage("Customer deleted successfully.");
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Delete customer error:", axiosError.response?.data);

      showMessage(
        axiosError.response?.data?.message || "Failed to delete customer",
        "error",
      );
    }
  };

  const filteredCustomers = useMemo(() => {
    const value = searchTerm.trim().toLowerCase();

    if (!value) {
      return customers;
    }

    return customers.filter((customer) => {
      return (
        customer.customer_name.toLowerCase().includes(value) ||
        customer.email?.toLowerCase().includes(value) ||
        customer.phone?.toLowerCase().includes(value) ||
        customer.address?.toLowerCase().includes(value)
      );
    });
  }, [customers, searchTerm]);

  return (
    <Layout pageTitle="Customer Management">
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>
              {editingCustomerId === null
                ? "Add New Customer"
                : "Update Customer"}
            </h2>

            <p>Enter the customer details below and save the information.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="customerName">Customer Name</label>

              <input
                id="customerName"
                type="text"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Enter customer name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="customerEmail">Email</label>

              <input
                id="customerEmail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter email address"
              />
            </div>

            <div className="form-group">
              <label htmlFor="customerPhone">Phone</label>

              <input
                id="customerPhone"
                type="text"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter phone number"
              />
            </div>

            <div className="form-group">
              <label htmlFor="customerAddress">Address</label>

              <input
                id="customerAddress"
                type="text"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Enter customer address"
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="primary-button" type="submit" disabled={loading}>
              {loading
                ? "Saving..."
                : editingCustomerId === null
                  ? "Add Customer"
                  : "Update Customer"}
            </button>

            {editingCustomerId !== null && (
              <button
                className="cancel-button"
                type="button"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && (
          <div
            className={
              messageType === "success"
                ? "status-message success-message"
                : "status-message error-message"
            }
          >
            {message}
          </div>
        )}
      </div>

      <div className="content-card">
        <div className="customer-list-header">
          <div>
            <h2>Customer List</h2>

            <p>
              Total customers: <strong>{customers.length}</strong>
            </p>
          </div>

          <div className="search-box">
            <FaSearch />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search customers..."
            />
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="empty-state">
            <h3>No customers found</h3>

            <p>Add a new customer or try a different search term.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>#{customer.id}</td>
                    <td>
                      <strong>{customer.customer_name}</strong>
                    </td>
                    <td>{customer.email || "-"}</td>
                    <td>{customer.phone || "-"}</td>
                    <td>{customer.address || "-"}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          type="button"
                          onClick={() => editCustomer(customer)}
                        >
                          <FaEdit />
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          type="button"
                          onClick={() => deleteCustomer(customer.id)}
                        >
                          <FaTrash />
                          Delete
                        </button>
                      </div>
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

export default Customers;
