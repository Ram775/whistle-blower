import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import {
  ShieldAlert,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { notify } from "../../utils/notify";

const initialFormData = {
  email: "",
  password: "",
};

const Login = () => {
  const [formData, setFormData] = useState(initialFormData);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();
  const { login } = useAuth();

  /* ---------- VALIDATION ---------- */

  const validateField = (name, value) => {
    let error = "";

    if (name === "email") {
      const trimmed = value.trim();

      if (!trimmed) {
        error = "Email Address is required.";
      } else {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        if (!emailRegex.test(trimmed)) {
          error = "Please enter a valid email address.";
        } else if (trimmed.length > 254) {
          error = "Email address is too long.";
        }
      }
    }

    if (name === "password") {
      if (!value) {
        error = "Password is required.";
      } else if (value.length < 6) {
        error = "Password must be at least 6 characters.";
      } else if (value.length > 128) {
        error = "Password is too long.";
      }
    }

    return error;
  };

  const validateForm = () => {
    const newErrors = {};

    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key]);

      if (error) {
        newErrors[key] = error;
      }
    });

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  /* ---------- HANDLE CHANGE ---------- */

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  /* ---------- HANDLE BLUR ---------- */

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value);

    setErrors((prev) => ({
      ...prev,
      [name]: error,
    }));
  };

  /* ---------- SUBMIT ---------- */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || isBlocked) return;

    if (!validateForm()) return;

    setLoading(true);

    try {
      const response = await authService.adminLogin({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (response?.status && response?.user) {
        login(response.user);

        setAttemptsLeft(null);
        setErrors({});

        notify.success("Login Successful! Welcome back.");

        navigate("/admin/dashboard", { replace: true });
      } else {
        notify.error(response?.message || "Login failed.");
      }
    } catch (err) {
      const data = err.response?.data;

      // IP Blocked
      if (data?.blocked) {
        setIsBlocked(true);
        setAttemptsLeft(0);

        notify.error(
          data.message ||
            "Your IP has been blocked. Try again after 15 minutes.",
        );
      }

      // Remaining Attempts
      else if (data?.attempts_remaining !== undefined) {
        const remaining = Number(data.attempts_remaining);

        setAttemptsLeft(remaining);

        if (remaining <= 0) {
          setIsBlocked(true);
        }

        notify.error(data.message || "Invalid Credentials.");
      }

      // Other Errors
      else {
        notify.error(data?.message || "Invalid Credentials. Please check.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (

     <>
    <Helmet>
      <title>Admin Login | GIC Re Whistle-Blower Portal</title>

      <meta
        name="description"
        content="Secure administrator login for the GIC Re Whistle-Blower Portal. Access the administrative dashboard using authorized credentials."
      />

      <meta name="robots" content="noindex, nofollow" />
      <meta name="googlebot" content="noindex, nofollow" />
      <meta name="author" content="GIC Re" />

      <meta
        property="og:title"
        content="Admin Login | GIC Re Whistle-Blower Portal"
      />
      <meta
        property="og:description"
        content="Secure administrator access to the GIC Re Whistle-Blower Portal."
      />
      <meta property="og:type" content="website" />
    </Helmet>

    <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9] p-3 sm:p-4 md:p-6 lg:p-8">
      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[auto] lg:min-h-[600px]">
        {/* LEFT PANEL */}
        <div className="hidden sm:flex bg-[#EEEEEE] flex-col items-center justify-between px-6 sm:px-8 md:px-10 lg:px-8 xl:px-12 py-8 sm:py-10 md:py-12 text-center border-b lg:border-b-0 lg:border-r border-gray-200">
          <div className="flex flex-col items-center justify-center w-full flex-1">
            <img
              src="/images/logo.png"
              alt="Portal Logo"
              className="w-auto h-14 sm:h-16 md:h-20 lg:h-24 object-contain mb-6 sm:mb-8"
            />

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-wide text-[#162f6a]">
              GIC Re
            </h1>

            <h2 className="text-2xl sm:text-3xl md:text-[38px] font-bold leading-tight tracking-wide text-gray-800 mt-2">
              Whistle-Blower Portal
            </h2>

            <div className="flex items-center gap-2 mt-5 sm:mt-6 mb-5">
              <div className="w-12 h-1 bg-[#162f6a] rounded-full" />
              <div className="w-6 h-1 bg-yellow-400 rounded-full" />
            </div>

            <p className="text-sm sm:text-base md:text-lg leading-7 sm:leading-8 max-w-xs sm:max-w-sm text-gray-600 px-2">
              Secure Digital Access to the GIC Re Whistle-Blower Portal. Your
              information is protected with secure authentication and a reliable
              digital access system.
            </p>
          </div>

          <div className="text-center mt-8 sm:mt-10 md:mt-12">
            <p className="text-sm sm:text-base font-semibold text-gray-700">
              GIC Re - Whistle-Blower Portal
            </p>

            <p className="text-xs sm:text-sm text-gray-500 mt-2">
              © {new Date().getFullYear()} GIC Re. All Rights Reserved.
            </p>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex items-center justify-center px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 py-8 sm:py-10 md:py-12 bg-white">
          <div className="w-full max-w-md">
            {/* HEADER */}
            <div className="mb-6 sm:mb-8 md:mb-9">
              <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900">
                Admin Sign In
              </h2>

              <p className="text-xs sm:text-sm text-gray-500 mt-1.5 sm:mt-2">
                Sign in with your administrative credentials
              </p>
            </div>

            {/* ATTEMPTS WARNING */}
            {attemptsLeft !== null && attemptsLeft > 0 && !isBlocked && (
              <div className="bg-amber-50 border-l-4 border-amber-500 text-amber-900 p-3.5 rounded-r-lg mb-4 sm:mb-5 text-xs sm:text-sm flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />

                <p className="leading-relaxed">
                  <span className="font-semibold">Security Warning:</span> Only{" "}
                  <span className="font-bold underline">{attemptsLeft}</span>{" "}
                  attempt{attemptsLeft !== 1 ? "s" : ""} remaining before a
                  15-minute IP lockout.
                </p>
              </div>
            )}

            {/* IP BLOCKED */}
            {isBlocked && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-900 p-3.5 rounded-r-lg mb-4 sm:mb-5 text-xs sm:text-sm flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />

                <p className="leading-relaxed">
                  <span className="font-semibold">
                    Access Temporarily Blocked:
                  </span>{" "}
                  Too many failed attempts. Please try again after 15 minutes.
                </p>
              </div>
            )}

            {/* LOGIN FORM */}
            <form onSubmit={handleSubmit} noValidate>
              {/* EMAIL */}
              <div className="mb-4 sm:mb-5">
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="admin@gicre.in"
                    disabled={isBlocked || loading}
                    autoComplete="username"
                    className={`w-full h-11 sm:h-12 pl-10 pr-3 sm:pr-4 bg-[#eaf1fc] border rounded-lg text-sm sm:text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition disabled:opacity-60 disabled:cursor-not-allowed ${
                      errors.email
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-gray-200"
                    }`}
                  />
                </div>

                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

              {/* PASSWORD */}
              <div className="mb-4 sm:mb-5">
                <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700">
                    Password <span className="text-red-500">*</span>
                  </label>

                  <Link
                    to="/admin/forgot-password"
                    className="text-xs font-medium text-blue-700 hover:text-blue-900 hover:underline transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="••••••••"
                    disabled={isBlocked || loading}
                    autoComplete="current-password"
                    className={`w-full h-11 sm:h-12 pl-10 pr-10 bg-[#eaf1fc] border rounded-lg text-sm sm:text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition disabled:opacity-60 disabled:cursor-not-allowed ${
                      errors.password
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-gray-200"
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isBlocked || loading}
                    tabIndex={-1}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none disabled:opacity-50"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={loading || isBlocked}
                className="w-full h-11 sm:h-12 bg-[#0754a0] hover:bg-[#003b78] text-white text-sm sm:text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition duration-300 disabled:bg-blue-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : isBlocked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>IP Temporarily Blocked</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default Login;
