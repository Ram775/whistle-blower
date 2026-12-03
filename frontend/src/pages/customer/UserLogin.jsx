import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";

import { AlertTriangle, Lock } from "lucide-react";
import { notify } from "../../utils/notify";

const UserLogin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const requestLock = useRef(false);

  const [formData, setFormData] = useState({
    id_type: "PAN Number",
    id_number: "",
    dob: "",
  });

  const [loading, setLoading] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [errors, setErrors] = useState({});

  // Local date in YYYY-MM-DD format
  const getLocalDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  /* ---------- VALIDATION HELPERS ---------- */

  const validateField = (name, value, idType = formData.id_type) => {
    let error = "";

    if (name === "id_number") {
      const trimmed = value.trim();

      if (!trimmed) {
        error = "Identity Number is required.";
      } else {
        switch (idType) {
          case "PAN Number":
            if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(trimmed.toUpperCase())) {
              error =
                "Invalid PAN. Format: ABCDE1234F (5 letters, 4 digits, 1 letter).";
            }
            break;

          case "Passport Number":
            if (!/^[A-Z][0-9]{7}$/.test(trimmed.toUpperCase())) {
              error =
                "Invalid Passport Number. Format: A1234567 (1 letter followed by 7 digits).";
            }
            break;

          case "VoterID Number":
            if (!/^[A-Z]{3}[0-9]{7}$/.test(trimmed.toUpperCase())) {
              error =
                "Invalid Voter ID. Format: ABC1234567 (3 letters followed by 7 digits).";
            }
            break;

          case "Adhar Number":
            if (!/^\d{12}$/.test(trimmed.replace(/\s/g, ""))) {
              error = "Invalid Aadhaar Number. Must be exactly 12 digits.";
            }
            break;

          case "Employee ID":
            if (!/^[A-Za-z0-9]{4,20}$/.test(trimmed)) {
              error =
                "Invalid Employee ID. Must be 4–20 alphanumeric characters.";
            }
            break;

          default:
            if (trimmed.length < 3) {
              error = "Identity Number must be at least 3 characters.";
            }
        }
      }
    }

    if (name === "dob") {
      if (!value) {
        error = "Date of Birth is required.";
      } else {
        const dob = new Date(`${value}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (isNaN(dob.getTime())) {
          error = "Please enter a valid Date of Birth.";
        } else if (dob > today) {
          error = "Date of Birth cannot be in the future.";
        } else {
          let age = today.getFullYear() - dob.getFullYear();

          const monthDifference = today.getMonth() - dob.getMonth();

          if (
            monthDifference < 0 ||
            (monthDifference === 0 && today.getDate() < dob.getDate())
          ) {
            age--;
          }

          if (age < 18) {
            error = "You must be at least 18 years old.";
          } else if (age > 120) {
            error = "Please enter a valid Date of Birth.";
          }
        }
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

    let finalValue = value;

    if (name === "id_number") {
      if (
        ["PAN Number", "Passport Number", "VoterID Number"].includes(
          formData.id_type,
        )
      ) {
        finalValue = value.toUpperCase();
      }
    }

    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // Identity type change
  const handleIdTypeChange = (e) => {
    const selectedType = e.target.value;

    setFormData((prev) => ({
      ...prev,
      id_type: selectedType,
      id_number: "",
    }));

    setErrors((prev) => ({
      ...prev,
      id_number: "",
    }));
  };

  /* ---------- SUBMIT ---------- */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (requestLock.current || loading || isBlocked) return;

    if (!validateForm()) {
      notify.error("Please correct the highlighted fields.");
      return;
    }

    requestLock.current = true;

    setLoading(true);
    setAttemptsLeft(null);

    try {
      const response = await authService.customerLogin(formData);

      if (response?.status && response?.user) {
        login(response.user);

        notify.success(`Welcome back, ${response.user.first_name || "User"}!`);

        navigate("/dashboard", { replace: true });
      } else {
        notify.error(response?.message || "Login failed.");
      }
    } catch (err) {
      const data = err.response?.data;

      if (data?.blocked) {
        setIsBlocked(true);
        setAttemptsLeft(null);

        notify.error(
          data.message ||
            "Your IP has been blocked due to too many failed attempts.",
        );
      } else if (data?.attempts_remaining !== undefined) {
        const remaining = Number(data.attempts_remaining);

        setAttemptsLeft(Number.isFinite(remaining) ? remaining : null);

        notify.error(data.message || "Invalid Credentials.");
      } else {
        notify.error(data?.message || "Invalid Login Details.");
      }
    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-11 sm:h-12 px-3 sm:px-4 bg-[#eaf1fc] border border-gray-200 rounded-lg text-sm sm:text-base text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition disabled:opacity-60 disabled:cursor-not-allowed";

  return (
    <>
      <Helmet>
        <title>Login | GIC Re Whistle-Blower Portal</title>

        <meta
          name="description"
          content="Securely sign in to the GIC Re Whistle-Blower Portal to access your account and manage your complaints."
        />

        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta name="author" content="GIC Re" />

        <meta
          property="og:title"
          content="Login | GIC Re Whistle-Blower Portal"
        />

        <meta
          property="og:description"
          content="Secure login portal for GIC Re Whistle-Blower Portal."
        />

        <meta property="og:type" content="website" />
      </Helmet>

      {/* MAIN LANDMARK */}
      <main
        id="main-content"
        className="min-h-screen flex items-center justify-center bg-[#f4f6f9] p-3 sm:p-4 md:p-6 lg:p-8"
      >
        <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[auto] lg:min-h-[600px]">
          {/* LEFT PANEL */}
          <section
            aria-label="Portal information"
            className="hidden sm:flex bg-[#EEEEEE] flex-col items-center justify-between px-6 sm:px-8 md:px-10 lg:px-8 xl:px-12 py-8 sm:py-10 md:py-12 text-center border-b lg:border-b-0 lg:border-r border-gray-200"
          >
            <div className="flex flex-col items-center justify-center w-full flex-1">
              <img
                src="/images/logo.png"
                alt="GIC Re Whistle-Blower Portal logo"
                className="w-auto h-14 sm:h-16 md:h-20 lg:h-24 object-contain mb-6 sm:mb-8"
              />

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-wide text-[#162f6a]">
                GIC Re
              </h1>

              <h2 className="text-2xl sm:text-3xl md:text-[38px] font-bold leading-tight tracking-wide text-gray-800 mt-2">
                Whistle-Blower Portal
              </h2>

              <div
                aria-hidden="true"
                className="flex items-center gap-2 mt-5 sm:mt-6 mb-5"
              >
                <div className="w-12 h-1 bg-[#162f6a] rounded-full" />
                <div className="w-6 h-1 bg-yellow-400 rounded-full" />
              </div>

              <p className="text-sm sm:text-base md:text-lg leading-7 sm:leading-8 max-w-xs sm:max-w-sm text-gray-600 px-2">
                Secure Digital Access to the GIC Re Whistle-Blower Portal. Your
                information is protected with secure authentication and a
                reliable digital access system.
              </p>
            </div>

            <footer className="text-center mt-8 sm:mt-10 md:mt-12">
              <p className="text-sm sm:text-base font-semibold text-gray-700">
                GIC Re - Whistle-Blower Portal
              </p>

              <p className="text-xs sm:text-sm text-gray-500 mt-2">
                © {new Date().getFullYear()} GIC Re. All Rights Reserved.
              </p>
            </footer>
          </section>

          {/* RIGHT PANEL */}
          <section
            aria-label="User sign in"
            className="flex items-center justify-center px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 py-8 sm:py-10 md:py-12 bg-white"
          >
            <div className="w-full max-w-md">
              {/* HEADER */}
              <header className="mb-6 sm:mb-8 md:mb-9">
                <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900">
                  Sign In
                </h2>

                <p className="text-xs sm:text-sm text-gray-500 mt-1.5 sm:mt-2">
                  Please enter your credentials
                </p>
              </header>

              {/* ATTEMPTS LEFT */}
              {attemptsLeft !== null && attemptsLeft > 0 && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="bg-amber-50 border-l-4 border-amber-500 text-amber-900 p-3.5 rounded-r-lg mb-4 sm:mb-5 text-xs sm:text-sm flex items-start gap-3"
                >
                  <AlertTriangle
                    aria-hidden="true"
                    focusable="false"
                    className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
                  />

                  <p className="leading-relaxed">
                    <span className="font-semibold">Security Warning:</span>{" "}
                    Only{" "}
                    <span className="font-bold underline">{attemptsLeft}</span>{" "}
                    attempt{attemptsLeft !== 1 ? "s" : ""} remaining before a
                    15-minute IP lockout.
                  </p>
                </div>
              )}

              {/* IP BLOCKED */}
              {isBlocked && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="bg-red-50 border-l-4 border-red-500 text-red-900 p-3.5 rounded-r-lg mb-4 sm:mb-5 text-xs sm:text-sm flex items-start gap-3"
                >
                  <Lock
                    aria-hidden="true"
                    focusable="false"
                    className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                  />

                  <p className="leading-relaxed">
                    <span className="font-semibold">
                      Access Temporarily Blocked:
                    </span>{" "}
                    Too many failed attempts. Please try again after 15 minutes.
                  </p>
                </div>
              )}

              {/* LOGIN FORM */}
              <form
                onSubmit={handleSubmit}
                aria-label="User login form"
                noValidate
              >
                {/* ID TYPE */}
                <div className="mb-4 sm:mb-5">
                  <label
                    htmlFor="id_type"
                    className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2"
                  >
                    Identity Type{" "}
                    <span className="text-red-500" aria-hidden="true">
                      *
                    </span>
                  </label>

                  <select
                    id="id_type"
                    name="id_type"
                    value={formData.id_type}
                    onChange={handleIdTypeChange}
                    disabled={isBlocked || loading}
                    className={inputClass}
                    required
                    aria-required="true"
                  >
                    <option value="PAN Number">PAN Number</option>
                    <option value="Passport Number">Passport Number</option>
                    <option value="VoterID Number">VoterID Number</option>
                    <option value="Adhar Number">Aadhaar Number</option>
                    <option value="Employee ID">Employee ID</option>
                  </select>
                </div>

                {/* ID NUMBER */}
                <div className="mb-4 sm:mb-5">
                  <label
                    htmlFor="id_number"
                    className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2"
                  >
                    Identity Number{" "}
                    <span className="text-red-500" aria-hidden="true">
                      *
                    </span>
                  </label>

                  <input
                    id="id_number"
                    type="text"
                    name="id_number"
                    value={formData.id_number}
                    onChange={handleChange}
                    onBlur={(e) => {
                      const error = validateField("id_number", e.target.value);

                      setErrors((prev) => ({
                        ...prev,
                        id_number: error,
                      }));
                    }}
                    placeholder={`Enter your ${formData.id_type}`}
                    disabled={isBlocked || loading}
                    autoComplete="off"
                    className={`${inputClass} ${
                      errors.id_number
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : ""
                    }`}
                    required
                    aria-required="true"
                    aria-invalid={!!errors.id_number}
                    aria-describedby={
                      errors.id_number ? "id_number_error" : undefined
                    }
                  />

                  {errors.id_number && (
                    <p
                      id="id_number_error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.id_number}
                    </p>
                  )}
                </div>

                {/* DATE OF BIRTH */}
                <div className="mb-4 sm:mb-5">
                  <label
                    htmlFor="dob"
                    className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2"
                  >
                    Date of Birth{" "}
                    <span className="text-red-500" aria-hidden="true">
                      *
                    </span>
                  </label>

                  <input
                    id="dob"
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    onBlur={(e) => {
                      const error = validateField("dob", e.target.value);

                      setErrors((prev) => ({
                        ...prev,
                        dob: error,
                      }));
                    }}
                    max={getLocalDate()}
                    disabled={isBlocked || loading}
                    className={`${inputClass} ${
                      errors.dob
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : ""
                    }`}
                    required
                    aria-required="true"
                    aria-invalid={!!errors.dob}
                    aria-describedby={errors.dob ? "dob_error" : undefined}
                  />

                  {errors.dob && (
                    <p
                      id="dob_error"
                      role="alert"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {errors.dob}
                    </p>
                  )}
                </div>

                {/* LOGIN BUTTON */}
                <button
                  type="submit"
                  disabled={loading || isBlocked}
                  aria-busy={loading}
                  className="w-full h-11 sm:h-12 bg-[#0754a0] hover:bg-[#003b78] text-white text-sm sm:text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition duration-300 disabled:bg-blue-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  {loading ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                      />
                      <span>Signing In...</span>
                    </>
                  ) : isBlocked ? (
                    <>
                      <Lock
                        aria-hidden="true"
                        focusable="false"
                        className="w-4 h-4"
                      />
                      <span>IP Temporarily Blocked</span>
                    </>
                  ) : (
                    <span>Sign In</span>
                  )}
                </button>
              </form>

              {/* REGISTER LINK */}
              <div className="text-center mt-6 sm:mt-7 text-xs sm:text-sm text-gray-600">
                Don't have an account?
                <Link
                  to="/register"
                  className="ml-1 text-blue-700 font-semibold hover:text-blue-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded-sm"
                >
                  Register Here
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
};

export default UserLogin;
