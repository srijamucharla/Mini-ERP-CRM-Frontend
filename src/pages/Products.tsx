import { useCallback, useEffect, useMemo, useState } from "react";
import axios, { AxiosError } from "axios";
import { FiEdit2, FiPackage, FiSearch, FiTrash2 } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";

type Product = {
  id: number;
  product_name: string;
  description?: string;
  price: number;
  quantity: number;
  created_at?: string;
};

type ErrorResponse = {
  message?: string;
};

const PRODUCT_API = "http://localhost:4000/api/products";

function Products() {
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);

  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");

  const [editingProductId, setEditingProductId] = useState<number | null>(null);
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

  const fetchProducts = useCallback(async () => {
    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    try {
      const response = await axios.get<Product[]>(PRODUCT_API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setProducts(response.data);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Load products error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }

      showErrorMessage(
        axiosError.response?.data?.message || "Failed to load products",
      );
    }
  }, [navigate, token]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    const searchValue = searchText.trim().toLowerCase();

    if (!searchValue) {
      return products;
    }

    return products.filter((product) => {
      return (
        product.product_name.toLowerCase().includes(searchValue) ||
        (product.description || "").toLowerCase().includes(searchValue) ||
        String(product.id).includes(searchValue)
      );
    });
  }, [products, searchText]);

  const clearForm = () => {
    setProductName("");
    setDescription("");
    setPrice("");
    setQuantity("");
    setEditingProductId(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    const numericPrice = Number(price);
    const numericQuantity = Number(quantity);

    if (productName.trim() === "") {
      showErrorMessage("Enter the product name.");
      return;
    }

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      showErrorMessage("Enter a valid price.");
      return;
    }

    if (
      Number.isNaN(numericQuantity) ||
      numericQuantity < 0 ||
      !Number.isInteger(numericQuantity)
    ) {
      showErrorMessage("Enter a valid whole-number quantity.");
      return;
    }

    const productData = {
      product_name: productName.trim(),
      description: description.trim(),
      price: numericPrice,
      quantity: numericQuantity,
    };

    setMessage("");
    setLoading(true);

    try {
      if (editingProductId === null) {
        const response = await axios.post<Product>(PRODUCT_API, productData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        setProducts((previousProducts) => [response.data, ...previousProducts]);

        showSuccessMessage("Product added successfully.");
      } else {
        const response = await axios.put<Product>(
          `${PRODUCT_API}/${editingProductId}`,
          productData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        setProducts((previousProducts) =>
          previousProducts.map((product) =>
            product.id === editingProductId ? response.data : product,
          ),
        );

        showSuccessMessage("Product updated successfully.");
      }

      clearForm();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Save product error:", axiosError.response?.data);

      if (axiosError.response?.status === 401) {
        showErrorMessage("Login expired. Please log in again.");
      } else if (axiosError.response?.status === 403) {
        showErrorMessage("You do not have permission to save products.");
      } else {
        showErrorMessage(
          axiosError.response?.data?.message || "Failed to save product",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const editProduct = (product: Product) => {
    setEditingProductId(product.id);
    setProductName(product.product_name);
    setDescription(product.description || "");
    setPrice(String(product.price));
    setQuantity(String(product.quantity));
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const cancelEdit = () => {
    clearForm();
    showSuccessMessage("Edit cancelled.");
  };

  const deleteProduct = async (productId: number) => {
    if (!token) {
      showErrorMessage("Please log in again.");
      navigate("/");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this product?",
    );

    if (!confirmed) {
      return;
    }

    try {
      await axios.delete(`${PRODUCT_API}/${productId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setProducts((previousProducts) =>
        previousProducts.filter((product) => product.id !== productId),
      );

      if (editingProductId === productId) {
        clearForm();
      }

      showSuccessMessage("Product deleted successfully.");
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      console.error("Delete product error:", axiosError.response?.data);

      showErrorMessage(
        axiosError.response?.data?.message || "Failed to delete product",
      );
    }
  };

  return (
    <Layout
      pageTitle="Product Management"
      pageDescription="Create, update and manage products"
    >
      <div className="content-card">
        <div className="section-heading">
          <div>
            <h2>
              {editingProductId === null ? "Add Product" : "Update Product"}
            </h2>

            <p>
              {editingProductId === null
                ? "Enter the product details below."
                : `You are editing product ID ${editingProductId}.`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="productName">Product Name</label>

              <input
                id="productName"
                type="text"
                value={productName}
                onChange={(event) => setProductName(event.target.value)}
                placeholder="Enter product name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>

              <input
                id="description"
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Enter product description"
              />
            </div>

            <div className="form-group">
              <label htmlFor="price">Price</label>

              <input
                id="price"
                type="number"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="Enter price"
                min="0"
                step="0.01"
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
                min="0"
                step="1"
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="primary-button" type="submit" disabled={loading}>
              {loading
                ? "Saving..."
                : editingProductId === null
                  ? "Add Product"
                  : "Update Product"}
            </button>

            {editingProductId !== null && (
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
            <h2>Product List</h2>
            <p>
              {filteredProducts.length} product
              {filteredProducts.length === 1 ? "" : "s"} found
            </p>
          </div>

          <div className="search-box">
            <FiSearch />

            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search products..."
            />
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="empty-state">
            <FiPackage size={34} />

            <h3>No products found</h3>

            <p>Add a product or change your search text.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product Name</th>
                  <th>Description</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>#{product.id}</td>

                    <td>
                      <strong>{product.product_name}</strong>
                    </td>

                    <td>{product.description || "-"}</td>

                    <td>₹{Number(product.price).toFixed(2)}</td>

                    <td>
                      <span
                        className={
                          product.quantity === 0
                            ? "stock-badge stock-out"
                            : product.quantity <= 5
                              ? "stock-badge stock-low"
                              : "stock-badge stock-available"
                        }
                      >
                        {product.quantity}
                      </span>
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          type="button"
                          onClick={() => editProduct(product)}
                        >
                          <FiEdit2 />
                          Edit
                        </button>

                        <button
                          className="delete-button"
                          type="button"
                          onClick={() => deleteProduct(product.id)}
                        >
                          <FiTrash2 />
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

export default Products;
