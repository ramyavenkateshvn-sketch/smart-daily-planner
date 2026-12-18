
import { useState } from "react";
import "./Auth.css";
import {
  signInWithGoogle,
  signInWithGitHub,registerWithEmail,
  loginWithEmail,
  resetUserPassword
} from "./firebase";
import {
  sendEmailVerification,
  reload,
  updateProfile
} from "firebase/auth";

const API_URL = "http://127.0.0.1:5000";


function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const completeSocialLogin = async (result) => {
    const idToken = await result.user.getIdToken();

    const response = await fetch(`${API_URL}/api/firebase-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ id_token: idToken })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Social login failed");
    }

    localStorage.setItem("token", data.access_token);
    onLogin(data.user);
  };

  const handleGoogleLogin = async () => {
    try {
      setMessage("Connecting to Google...");
      const result = await signInWithGoogle();
      await completeSocialLogin(result);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleGitHubLogin = async () => {
    try {
      setMessage("Connecting to GitHub...");
      const result = await signInWithGitHub();
      await completeSocialLogin(result);
    } catch (error) {
      setMessage(error.message);
    }
  };

const handleSubmit = async (e) => {
  e.preventDefault();

  try {
  setMessage("");

  if (isRegister && password !== confirmPassword) {
    setMessage("Passwords do not match!");
    return;
  }

  setLoading(true);

    let result;

   if (isRegister) {
  result = await registerWithEmail(email, password);

  await updateProfile(result.user, {
    displayName: name
  });

  await sendEmailVerification(result.user);

  setMessage("Verification email sent! Please check your inbox.");

  return;
} else {
  result = await loginWithEmail(email, password);

  await reload(result.user);

  console.log("Email verified:", result.user.emailVerified);

  if (!result.user.emailVerified) {
    setMessage("Please verify your email before logging in.");
    return;
  }
}

    const idToken = await result.user.getIdToken();

    const response = await fetch(`${API_URL}/api/firebase-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ id_token: idToken })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Authentication failed");
    }

    localStorage.setItem("token", data.access_token);
    localStorage.setItem("user", JSON.stringify(data.user));

    onLogin(data.user);

  } 
   catch (err) {
  console.error("Authentication error:", err);
  setMessage(getFriendlyError(err));
}
  
  finally {
    setLoading(false);
  }
};
const getFriendlyError = (error) => {
  switch (error.code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Please sign in.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/weak-password":
      return "Your password is too weak. Use at least 8 characters.";

    case "auth/invalid-credential":
      return "Incorrect email or password. Please try again.";

    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";

    case "auth/network-request-failed":
      return "Network error. Check your internet connection.";

    default:
      return "Something went wrong. Please try again.";
  }
};

const handleForgotPassword = async () => {
  if (!email) {
    setMessage("Please enter your email address first.");
    return;
  }

  try {
    setMessage("");
    await resetUserPassword(email);
    setMessage("Password reset link sent! Please check your email.");
  } catch (err) {
    setMessage(err.message);
  }
};

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="brand-icon">✓</div>
        <span>DayFlow</span>
      </div>

      <div className="auth-card">
        <div className="auth-heading">
          <h1>{isRegister ? "Create your account" : "Welcome back!"}</h1>
          <p>
            {isRegister
              ? "Start organizing your day with DayFlow."
              : "Organize your day. Achieve your goals."}
          </p>
        </div>

        <div className="social-buttons">
          <button type="button" onClick={handleGoogleLogin}>
    Google
  </button>

  <button type="button" onClick={handleGitHubLogin}>
    GitHub
  </button>
  
        </div>

        <div className="auth-divider">
          <span>OR CONTINUE WITH EMAIL</span>
        </div>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label>
            Password
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
              />
              {isRegister && (
  <label>
    Confirm Password
    <input
      type={showPassword ? "text" : "password"}
      value={confirmPassword}
      onChange={(e) => setConfirmPassword(e.target.value)}
      placeholder="Re-enter your password"
      required
    />
  </label>
)}
              {!isRegister && (
  <button
    type="button"
    onClick={handleForgotPassword}
  >
    Forgot Password?
  </button>
)}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          <button className="auth-submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : isRegister
              ? "Create account"
              : "Sign in"}
          </button>
        </form>

        {message && <p className="auth-message">{message}</p>}

        <p className="auth-switch">
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}
          <button onClick={() => {
            setIsRegister(!isRegister);
            setMessage("");
          }}>
            {isRegister ? "Sign in" : "Create account"}
          </button>
        </p>
      </div>

      <footer>© 2026 DayFlow. Stay productive.</footer>
    </div>
  );

}


export default Auth;
