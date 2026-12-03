
import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  Mail,
  ArrowLeft,
  KeyRound,
  ArrowRight,
} from "lucide-react";

import api from "../../api/axios";
import { notify } from "../../utils/notify";

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    email: "",
    otp: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [resendTimer, setResendTimer] = useState(0);

  const timerRef = useRef(null);
  const requestRef = useRef(false);

  const { email, otp } = formData;

  // ==========================================
  // CLEANUP TIMER
  // ==========================================
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  // ==========================================
  // VALIDATION
  // ==========================================
  const validateField = (name, value) => {
    let error = "";
    const trimmed = String(value || "").trim();

    if (name === "email") {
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

    if (name === "otp") {
      if (!trimmed) {
        error = "OTP is required.";
      } else if (!/^\d{6}$/.test(trimmed)) {
        error = "OTP must be exactly 6 digits.";
      }
    }

    return error;
  };

  const validateForm = () => {
    const newErrors = {};

    if (step === 1) {
      const emailError = validateField("email", email);

      if (emailError) {
        newErrors.email = emailError;
      }
    } else {
      const otpError = validateField("otp", otp);

      if (otpError) {
        newErrors.otp = otpError;
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // ==========================================
  // HANDLE INPUT CHANGE
  // ==========================================
  const handleChange = (e) => {
    const { name, value } = e.target;

    let finalValue = value;

    if (name === "otp") {
      finalValue = value.replace(/\D/g, "").slice(0, 6);
    }

    if (name === "email") {
      finalValue = value;

      if (finalValue !== email) {
        setStep(1);

        setFormData((prev) => ({
          ...prev,
          email: finalValue,
          otp: "",
        }));

        setErrors({});

        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }

        setResendTimer(0);
        return;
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

  // ==========================================
  // RESEND TIMER
  // ==========================================
  const startResendTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setResendTimer(30);

    timerRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }

          return 0;
        }

        return prev - 1;
      });
    }, 1000);
  }, []);

  // ==========================================
  // REQUEST LOCK
  // ==========================================
  const startRequest = () => {
    if (requestRef.current) {
      return false;
    }

    requestRef.current = true;
    setLoading(true);

    return true;
  };

  const endRequest = () => {
    requestRef.current = false;
    setLoading(false);
  };

  // ==========================================
  // STEP 1: SEND OTP
  // ==========================================
  const handleSendOtp = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;
    if (!startRequest()) return;

    try {
      const response = await api.post(
        "/users/forgot-password/send-otp",
        {
          email: email.trim().toLowerCase(),
        },
        {
          withCredentials: true,
        }
      );

      if (response?.data?.status) {
        setFormData((prev) => ({
          ...prev,
          otp: "",
        }));

        setErrors({});
        setStep(2);

        startResendTimer();

        notify.success(
          response.data.message || "OTP sent to your email."
        );
      } else {
        notify.error(
          response?.data?.message || "Unable to send OTP."
        );
      }
    } catch (error) {
      console.error("Send OTP Error:", error);

      notify.error(
        error.response?.data?.message ||
          "Unable to send OTP. Please try again."
      );
    } finally {
      endRequest();
    }
  };

  // ==========================================
  // STEP 2: VERIFY OTP
  // ==========================================
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;
    if (!startRequest()) return;

    try {
      const response = await api.post(
        "/users/forgot-password/verify-otp",
        {
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
        },
        {
          withCredentials: true,
        }
      );

      if (response?.data?.status) {
        notify.success(
          response.data.message ||
            "OTP verified! Reset link sent to your email."
        );

        // Clear local OTP data
        setFormData((prev) => ({
          ...prev,
          otp: "",
        }));

        setErrors({});

        // Backend clears the OTP cookie after successful verification.
        // Reset link is sent to the registered email.
        navigate("/admin/login", {
          replace: true,
        });
      } else {
        notify.error(
          response?.data?.message || "OTP verification failed."
        );
      }
    } catch (error) {
      console.error("Verify OTP Error:", error);

      notify.error(
        error.response?.data?.message ||
          "OTP verification failed. Please try again."
      );
    } finally {
      endRequest();
    }
  };

  // ==========================================
  // RESEND OTP
  // ==========================================
  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading) return;
    if (!startRequest()) return;

    try {
      const response = await api.post(
        "/users/forgot-password/send-otp",
        {
          email: email.trim().toLowerCase(),
        },
        {
          withCredentials: true,
        }
      );

      if (response?.data?.status) {
        setFormData((prev) => ({
          ...prev,
          otp: "",
        }));

        setErrors({});

        startResendTimer();

        notify.success(
          response.data.message || "New OTP sent to your email."
        );
      } else {
        notify.error(
          response?.data?.message || "Failed to resend OTP."
        );
      }
    } catch (error) {
      console.error("Resend OTP Error:", error);

      notify.error(
        error.response?.data?.message ||
          "Unable to resend OTP. Please try again."
      );
    } finally {
      endRequest();
    }
  };

  // ==========================================
  // CHANGE EMAIL
  // ==========================================
  const handleChangeEmail = () => {
    setStep(1);

    setFormData((prev) => ({
      ...prev,
      otp: "",
    }));

    setErrors({});

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setResendTimer(0);
  };

  return (
    <>
      <Helmet>
        <title>Forgot Password | GIC Re Whistle-Blower Portal</title>

        <meta
          name="description"
          content="Reset your GIC Re Whistle-Blower Portal administrator password securely through email OTP verification."
        />

        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta name="author" content="GIC Re" />

        <meta
          property="og:title"
          content="Forgot Password | GIC Re Whistle-Blower Portal"
        />

        <meta
          property="og:description"
          content="Secure administrator password recovery through email OTP verification."
        />

        <meta property="og:type" content="website" />
      </Helmet>

      <main className="min-h-screen flex items-center justify-center bg-[#f4f6f9] p-3 sm:p-4 md:p-6 lg:p-8">
        <div className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[auto] lg:min-h-[600px]">

          {/* LEFT PANEL */}
          <div className="hidden sm:flex bg-[#EEEEEE] flex-col items-center justify-between px-6 sm:px-8 md:px-10 lg:px-8 xl:px-12 py-8 sm:py-10 md:py-12 text-center border-b lg:border-b-0 lg:border-r border-gray-200">
            <div className="flex flex-col items-center justify-center w-full flex-1">
              <img
                src="/images/logo.png"
                alt="GIC Re Portal Logo"
                className="w-auto h-14 sm:h-16 md:h-20 lg:h-24 object-contain mb-6 sm:mb-8"
              />

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-wide text-[#162f6a]">
                GIC Re
              </h1>

              <h2 className="text-2xl sm:text-3xl md:text-[38px] font-bold leading-tight tracking-wide text-gray-900 mt-2">
                Vigilance Portal
              </h2>

              <div
                className="flex items-center gap-2 mt-5 sm:mt-6 mb-5"
                aria-hidden="true"
              >
                <div className="w-12 h-1 bg-[#162f6a] rounded-full" />
                <div className="w-6 h-1 bg-yellow-500 rounded-full" />
              </div>

              <p className="text-sm sm:text-base md:text-lg leading-7 sm:leading-8 max-w-xs sm:max-w-sm text-gray-700 px-2">
                Secure Digital Access to the GIC Re Vigilance Portal. Your
                information is protected with secure authentication and a
                reliable digital access system.
              </p>
            </div>

            <div className="text-center mt-8 sm:mt-10 md:mt-12">
              <p className="text-sm sm:text-base font-semibold text-gray-800">
                GIC Re - Vigilance Portal
              </p>

              <p className="text-xs sm:text-sm text-gray-700 mt-2">
                © {new Date().getFullYear()} GIC Re. All Rights Reserved.
              </p>
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div className="flex items-center justify-center px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 py-8 sm:py-10 md:py-12 bg-white">
            <div className="w-full max-w-md">

              {/* HEADER */}
              <div className="mb-6 sm:mb-8 md:mb-9">
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#eaf1fc] text-[#0754a0]"
                    aria-hidden="true"
                  >
                    {step === 1 ? (
                      <Mail className="w-5 h-5" />
                    ) : (
                      <KeyRound className="w-5 h-5" />
                    )}
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900">
                      {step === 1 ? "Forgot Password?" : "Enter OTP"}
                    </h2>

                    <p className="text-xs sm:text-sm text-gray-700 mt-1">
                      {step === 1
                        ? "Enter your email to receive an OTP"
                        : `Enter the OTP sent to ${email}`}
                    </p>
                  </div>
                </div>
              </div>

              {/* STEP INDICATOR */}
              <div
                className="flex items-center gap-2 mb-6"
                role="progressbar"
                aria-label="Password recovery progress"
                aria-valuemin={1}
                aria-valuemax={2}
                aria-valuenow={step}
              >
                <div
                  className={`flex-1 h-1.5 rounded-full ${
                    step >= 1 ? "bg-[#0754a0]" : "bg-gray-300"
                  }`}
                />

                <div
                  className={`flex-1 h-1.5 rounded-full ${
                    step >= 2 ? "bg-[#0754a0]" : "bg-gray-300"
                  }`}
                />
              </div>

              {/* STEP 1: EMAIL */}
              {step === 1 && (
                <form onSubmit={handleSendOtp} noValidate>
                  <div className="mb-4 sm:mb-5">
                    <label
                      htmlFor="forgot-email"
                      className="block text-xs sm:text-sm font-medium text-gray-800 mb-1.5 sm:mb-2"
                    >
                      Email Address{" "}
                      <span className="text-red-700" aria-hidden="true">
                        *
                      </span>
                    </label>

                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#52627a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />

                      <input
                        id="forgot-email"
                        type="email"
                        name="email"
                        value={email}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validateField(
                            "email",
                            e.target.value
                          );

                          setErrors((prev) => ({
                            ...prev,
                            email: error,
                          }));
                        }}
                        placeholder="admin@gicre.in"
                        autoComplete="email"
                        maxLength={254}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                          errors.email ? "email-error" : undefined
                        }
                        className={`w-full min-h-[44px] h-11 sm:h-12 pl-10 pr-3 sm:pr-4 bg-[#eaf1fc] border rounded-lg text-sm sm:text-base text-gray-900 placeholder:text-[#52627a] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100 transition ${
                          errors.email
                            ? "border-red-700 focus:border-red-700 focus:ring-red-100"
                            : "border-gray-400"
                        }`}
                      />
                    </div>

                    {errors.email && (
                      <p
                        id="email-error"
                        role="alert"
                        className="mt-1.5 text-xs text-red-700 font-medium"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[44px] h-11 sm:h-12 bg-[#0754a0] hover:bg-[#003b78] text-white text-sm sm:text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition duration-300 disabled:bg-[#0754a0] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span
                          className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                          aria-hidden="true"
                        />
                        <span>Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Send OTP</span>
                        <ArrowRight
                          className="w-4 h-4"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* STEP 2: OTP */}
              {step === 2 && (
                <form onSubmit={handleVerifyOtp} noValidate>
                  <div className="mb-4 sm:mb-5">
                    <label
                      htmlFor="forgot-otp"
                      className="block text-xs sm:text-sm font-medium text-gray-800 mb-1.5 sm:mb-2"
                    >
                      Enter OTP{" "}
                      <span className="text-red-700" aria-hidden="true">
                        *
                      </span>
                    </label>

                    <div className="relative">
                      <KeyRound
                        className="w-4 h-4 text-[#52627a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />

                      <input
                        id="forgot-otp"
                        type="text"
                        name="otp"
                        value={otp}
                        onChange={handleChange}
                        onBlur={(e) => {
                          const error = validateField(
                            "otp",
                            e.target.value
                          );

                          setErrors((prev) => ({
                            ...prev,
                            otp: error,
                          }));
                        }}
                        placeholder="Enter 6-digit OTP"
                        maxLength={6}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        aria-invalid={Boolean(errors.otp)}
                        aria-describedby={
                          errors.otp ? "otp-error" : undefined
                        }
                        className={`w-full min-h-[44px] h-11 sm:h-12 pl-10 pr-3 sm:pr-4 bg-[#eaf1fc] border rounded-lg text-sm sm:text-base text-gray-900 placeholder:text-[#52627a] outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100 transition tracking-[0.4em] font-semibold ${
                          errors.otp
                            ? "border-red-700 focus:border-red-700 focus:ring-red-100"
                            : "border-gray-400"
                        }`}
                      />
                    </div>

                    {errors.otp && (
                      <p
                        id="otp-error"
                        role="alert"
                        className="mt-1.5 text-xs text-red-700 font-medium"
                      >
                        {errors.otp}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-3 gap-3">
                      <button
                        type="button"
                        onClick={handleChangeEmail}
                        disabled={loading}
                        className="min-h-[44px] px-1 text-xs sm:text-sm text-[#0754a0] font-semibold hover:text-[#003b78] hover:underline disabled:opacity-60"
                      >
                        Change Email?
                      </button>

                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendTimer > 0 || loading}
                        className="min-h-[44px] px-1 text-xs sm:text-sm font-semibold disabled:text-gray-600 disabled:cursor-not-allowed text-[#0754a0] hover:text-[#003b78] hover:underline"
                      >
                        {resendTimer > 0
                          ? `Resend in ${resendTimer}s`
                          : "Resend OTP"}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[44px] h-11 sm:h-12 bg-[#0754a0] hover:bg-[#003b78] text-white text-sm sm:text-base font-semibold rounded-lg shadow-md hover:shadow-lg transition duration-300 disabled:bg-[#0754a0] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span
                          className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                          aria-hidden="true"
                        />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify OTP &amp; Send Reset Link</span>
                        <ArrowRight
                          className="w-4 h-4"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* BACK TO LOGIN */}
              <div className="text-center mt-6 sm:mt-7 text-xs sm:text-sm text-gray-700">
                <Link
                  to="/admin/login"
                  className="min-h-[44px] px-2 inline-flex items-center justify-center text-[#0754a0] font-semibold hover:text-[#003b78] hover:underline"
                >
                  <ArrowLeft
                    className="w-4 h-4 mr-1"
                    aria-hidden="true"
                  />
                  Back to Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
};

export default ForgotPassword;
