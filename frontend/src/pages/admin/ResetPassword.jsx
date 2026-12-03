import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Lock, Eye, EyeOff, ArrowLeft, ShieldCheck } from "lucide-react";
import api from "../../api/axios";
import { notify } from "../../utils/notify";

const initialFormData = {
  new_password: "",
  confirm_new_password: "",
};

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initialFormData);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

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

  /* ---------- VALIDATION ---------- */

  const validateForm = () => {
    const newErrors = {};

    if (!formData.new_password) {
      newErrors.new_password = "New password is required.";
    } else if (formData.new_password.length < 8) {
      newErrors.new_password = "Password must be at least 8 characters.";
    } else if (formData.new_password.length > 128) {
      newErrors.new_password = "Password is too long.";
    }

    if (!formData.confirm_new_password) {
      newErrors.confirm_new_password = "Please confirm your password.";
    } else if (formData.new_password !== formData.confirm_new_password) {
      newErrors.confirm_new_password = "Passwords do not match.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  /* ---------- SUBMIT ---------- */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!token) {
      notify.error("Invalid or expired password reset link.");
      return;
    }

    if (!validateForm()) return;

    setLoading(true);

    try {
      const response = await api.post(
        `/users/reset-password/${encodeURIComponent(token)}`,
        {
          new_password: formData.new_password,
          confirm_new_password: formData.confirm_new_password,
        },
      );

      if (response.data?.status) {
        notify.success(
          response.data?.message ||
            "Password reset successfully! Please login.",
        );

        setFormData(initialFormData);
        navigate("/admin/login", { replace: true });
      } else {
        notify.error(response.data?.message || "Unable to reset password.");
      }
    } catch (error) {
      notify.error(
        error.response?.data?.message ||
          "Invalid or expired token. Please request a new reset link.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2.5 pr-11 border border-gray-300 rounded-lg text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition disabled:bg-gray-100 disabled:cursor-not-allowed";

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9] px-4 py-8">
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-md border border-gray-200 w-full max-w-md">
        {/* HEADER */}
        <div className="flex justify-center mb-4">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
            <Lock className="w-7 h-7 text-red-600" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-gray-900">
          Reset Password
        </h2>

        <p className="text-sm text-gray-500 text-center mt-2 mb-7">
          Create a new password for your account.
        </p>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* NEW PASSWORD */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              New Password <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

              <input
                type={showPassword ? "text" : "password"}
                name="new_password"
                value={formData.new_password}
                onChange={handleChange}
                placeholder="Enter new password"
                autoComplete="new-password"
                disabled={loading}
                className={`${inputClass} pl-10 ${
                  errors.new_password
                    ? "border-red-400 focus:border-red-500"
                    : ""
                }`}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={loading}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 disabled:opacity-50"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {errors.new_password && (
              <p className="text-xs text-red-600 mt-1.5">
                {errors.new_password}
              </p>
            )}

            <p className="text-xs text-gray-500 mt-1.5">
              Password must contain at least 8 characters.
            </p>
          </div>

          {/* CONFIRM PASSWORD */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Confirm Password <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirm_new_password"
                value={formData.confirm_new_password}
                onChange={handleChange}
                placeholder="Confirm new password"
                autoComplete="new-password"
                disabled={loading}
                className={`${inputClass} pl-10 ${
                  errors.confirm_new_password
                    ? "border-red-400 focus:border-red-500"
                    : ""
                }`}
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                disabled={loading}
                tabIndex={-1}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 disabled:opacity-50"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {errors.confirm_new_password && (
              <p className="text-xs text-red-600 mt-1.5">
                {errors.confirm_new_password}
              </p>
            )}
          </div>

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full bg-[#0754a0] text-white py-2.5 rounded-lg hover:bg-[#003b78] disabled:bg-blue-300 disabled:cursor-not-allowed transition font-semibold text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Resetting Password...
              </>
            ) : (
              <>
                <ShieldCheck size={17} />
                Reset Password
              </>
            )}
          </button>
        </form>

        {/* BACK TO LOGIN */}
        <div className="text-center mt-6">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900 hover:underline"
          >
            <ArrowLeft size={16} />
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
