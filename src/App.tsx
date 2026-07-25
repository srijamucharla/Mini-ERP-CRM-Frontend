import { useState } from "react";
import axios, { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";

type LoginResponse = {
  token: string;
  user?: {
    id?: number;
    name?: string;
    email?: string;
    role?: string;
  };
  message?: string;
};

type ErrorResponse = {
  message?: string;
};

function App() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post<LoginResponse>(
        "http://localhost:4000/api/users/login",
        {
          email,
          password,
        },
      );

      if (!response.data.token) {
        setMessage("Token not received");
        return;
      }

      localStorage.setItem("token", response.data.token);

      if (response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }

      navigate("/dashboard");
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;

      setMessage(
        axiosError.response?.data?.message ?? "Invalid email or password.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">ERP</div>

        <h1>Mini ERP CRM</h1>

        <p>Sign in to continue to your dashboard</p>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>

            <input
              type="email"
              placeholder="Enter email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>

            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {message && (
          <div className="status-message error-message">{message}</div>
        )}
      </div>
    </div>
  );
}

export default App;
