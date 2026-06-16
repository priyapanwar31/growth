import { useState, useEffect } from "react";

export default function AuthModal({ isOpen, onClose, onLogin, initialMode = "login" }) {
  const [isLogin, setIsLogin] = useState(initialMode === "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (isOpen) {
      setIsLogin(initialMode === "login");
      setName("");
      setEmail("");
      setPassword("");
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLogin && !name) {
      alert("Please enter your name");
      return;
    }
    if (!email || !password) {
      alert("Please fill in all fields");
      return;
    }
    try {
      const res = await fetch("/api/auth.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: isLogin ? "login" : "signup",
          name,
          email,
          password
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onLogin(data.user, data.token);
        onClose();
      } else {
        alert(data.error || "Authentication failed");
      }
    } catch (err) {
      console.error("Auth error:", err);
      alert("Server connection failed. Make sure your PHP backend is running!");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content auth-modal animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>&times;</button>
        
        <div className="auth-header">
          <h2>{isLogin ? "Welcome Back to Growth." : "Create Your Free Account"}</h2>
          <p>{isLogin ? "Log in to access your investment simulator" : "Start your mock investing journey today"}</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="e.g. Rahul Gupta"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-auth-submit">
            {isLogin ? "Log In Instantly" : "Create My Account"}
          </button>
        </form>

        <div className="auth-footer">
          {isLogin ? (
            <p>
              Don't have an account?{" "}
              <span onClick={() => setIsLogin(false)}>Sign Up Free</span>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <span onClick={() => setIsLogin(true)}>Log In</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
