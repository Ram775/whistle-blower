import { useState, useEffect } from "react";
import { Form, Input } from "antd";
import { CheckCircle2, Circle, ShieldCheck } from "lucide-react";

import { authService } from "../../services/authService";
import { notify } from "../../utils/notify";

const ChangePassword = () => {
  const [form] = Form.useForm();

  const [loading, setLoading] = useState(false);

  const [checks, setChecks] = useState({
    length: false,
    uppercase: false,
    number: false,
    special: false,
  });

  const newPasswordValue = Form.useWatch("new_password", form) || "";

  useEffect(() => {
    setChecks({
      length: newPasswordValue.length >= 8,
      uppercase: /[A-Z]/.test(newPasswordValue),
      number: /[0-9]/.test(newPasswordValue),
      special: /[@#$&]/.test(newPasswordValue),
    });
  }, [newPasswordValue]);

  // PASSWORD VALIDATION
  const isPasswordValid = (password) => {
    return (
      password.length >= 8 &&
      password.length <= 30 &&
      /^[A-Za-z0-9@#$&]+$/.test(password) &&
      /[A-Z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[@#$&]/.test(password)
    );
  };

  // CHARACTER RESTRICTION
  const handleKeyPress = (e) => {
    const allowedRegex = /^[A-Za-z0-9@#$&]$/;

    if (e.key.length === 1 && !allowedRegex.test(e.key)) {
      e.preventDefault();
      notify.error("Only alphanumeric and @ # $ & characters allowed");
    }
  };

  // PREVENT COPY / PASTE
  const handlePaste = (e) => {
    e.preventDefault();
    notify.error("Copy/Paste is not allowed");
  };

  // FORM SUBMISSION
  const onFinish = async (values) => {
    if (loading) return;

    if (!isPasswordValid(values.new_password)) {
      notify.error("Please fulfill all password requirements!");
      return;
    }

    if (values.new_password !== values.confirm_new_password) {
      notify.error("The two passwords do not match!");
      return;
    }

    if (values.old_password === values.new_password) {
      notify.error("New password must be different from current password.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        old_password: values.old_password,
        new_password: values.new_password,
        confirm_new_password: values.confirm_new_password,
      };

      const response = await authService.changePassword(payload);

      if (response?.status) {
        notify.success("Password updated successfully!");
        form.resetFields();
      } else {
        notify.error(response?.message || "Failed to change password");
      }
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to change password",
      );
    } finally {
      setLoading(false);
    }
  };

  // CLEAR FORM
  const handleClear = () => {
    form.resetFields();

    form.setFieldsValue({
      old_password: "",
      new_password: "",
      confirm_new_password: "",
    });
  };

  // PASSWORD INPUT ACCESSIBILITY STYLES
  const passwordInputStyles = {
    input: {
      minHeight: "44px",
    },
    suffix: {
      minWidth: "44px",
      minHeight: "44px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      marginInlineEnd: "0",
    },
  };

  // VALIDATION ITEM
  const ValidationItem = ({ label, isMet }) => (
    <div
      className={`flex items-center gap-2 text-xs transition-all ${
        isMet ? "text-green-600" : "text-gray-400"
      }`}
    >
      {isMet ? (
        <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
      ) : (
        <Circle size={14} className="shrink-0 opacity-50" aria-hidden="true" />
      )}

      <span className={isMet ? "font-semibold" : "font-normal"}>{label}</span>
    </div>
  );

  const inputClass =
    "w-full border border-gray-300 px-3 py-2.5 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition";

  const completedChecks = Object.values(checks).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* CARD */}
        <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
          {/* HEADER */}
          <div className="px-6 py-5 border-b border-gray-200 flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center">
              <ShieldCheck size={23} aria-hidden="true" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-800">
                Change Password
              </h2>

              <p className="text-sm text-gray-500 mt-0.5">
                Update your account password securely.
              </p>
            </div>
          </div>

          {/* FORM */}
          <div className="p-6">
            <Form
              form={form}
              layout="vertical"
              onFinish={onFinish}
              requiredMark={false}
              autoComplete="off"
            >
              {/* CURRENT PASSWORD */}
              <Form.Item
                label={
                  <span className="block text-sm font-semibold text-gray-700">
                    Current Password <span className="text-red-600">*</span>
                  </span>
                }
                name="old_password"
                rules={[
                  {
                    required: true,
                    message: "Current password is required",
                  },
                  {
                    max: 128,
                    message: "Current password is too long",
                  },
                ]}
              >
                <Input.Password
                  id="old_password"
                  placeholder="Enter your current password"
                  maxLength={128}
                  autoComplete="current-password"
                  className={`${inputClass} password-accessible-input`}
                  styles={passwordInputStyles}
                  visibilityToggle
                />
              </Form.Item>

              {/* NEW PASSWORD */}
              <div className="border-t border-gray-200 pt-5">
                <Form.Item
                  label={
                    <span className="block text-sm font-semibold text-gray-700">
                      New Password <span className="text-red-600">*</span>
                    </span>
                  }
                  name="new_password"
                  rules={[
                    {
                      required: true,
                      message: "New password is required",
                    },
                    {
                      validator: (_, value) => {
                        if (!value) {
                          return Promise.resolve();
                        }

                        if (!isPasswordValid(value)) {
                          return Promise.reject(
                            new Error(
                              "Password must be 8-30 characters with uppercase, number and special character (@#$&).",
                            ),
                          );
                        }

                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input.Password
                    id="new_password"
                    maxLength={30}
                    autoComplete="new-password"
                    onKeyDown={handleKeyPress}
                    onPaste={handlePaste}
                    onCopy={handlePaste}
                    onCut={handlePaste}
                    placeholder="Enter new password"
                    className={`${inputClass} password-accessible-input`}
                    styles={passwordInputStyles}
                    visibilityToggle
                  />
                </Form.Item>

                <p className="text-xs text-gray-500 -mt-4 mb-5">
                  Use 8-30 characters with uppercase letters, numbers and
                  special characters.
                </p>

                {/* PASSWORD REQUIREMENTS */}
                {newPasswordValue && (
                  <div className="mb-6 p-4 bg-gray-50 rounded-md border border-gray-200">
                    <p className="text-sm font-semibold text-gray-700 mb-3">
                      Password Requirements
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                      <ValidationItem
                        label="8+ Characters"
                        isMet={checks.length}
                      />

                      <ValidationItem
                        label="1 Uppercase (A-Z)"
                        isMet={checks.uppercase}
                      />

                      <ValidationItem
                        label="1 Number (0-9)"
                        isMet={checks.number}
                      />

                      <ValidationItem
                        label="Special (@#$&)"
                        isMet={checks.special}
                      />
                    </div>

                    <div className="mt-4 h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          completedChecks === 4
                            ? "bg-green-500 w-full"
                            : completedChecks >= 2
                              ? "bg-amber-400 w-1/2"
                              : "bg-red-400 w-1/4"
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* CONFIRM PASSWORD */}
              <Form.Item
                label={
                  <span className="block text-sm font-semibold text-gray-700">
                    Confirm New Password <span className="text-red-600">*</span>
                  </span>
                }
                name="confirm_new_password"
                dependencies={["new_password"]}
                rules={[
                  {
                    required: true,
                    message: "Please confirm your password",
                  },
                  {
                    max: 30,
                    message: "Password cannot exceed 30 characters",
                  },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("new_password") === value) {
                        return Promise.resolve();
                      }

                      return Promise.reject(
                        new Error("The two passwords do not match!"),
                      );
                    },
                  }),
                ]}
              >
                <Input.Password
                  id="confirm_new_password"
                  maxLength={30}
                  autoComplete="new-password"
                  onKeyDown={handleKeyPress}
                  onPaste={handlePaste}
                  onCopy={handlePaste}
                  onCut={handlePaste}
                  placeholder="Confirm new password"
                  className={`${inputClass} password-accessible-input`}
                  styles={passwordInputStyles}
                  visibilityToggle
                />
              </Form.Item>

              {/* FOOTER */}
              <div className="border-t border-gray-200 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-gray-500">
                  <span className="text-red-600">*</span> Mandatory fields
                </p>

                <div className="flex gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    aria-label="Clear password form"
                    onClick={handleClear}
                    disabled={loading}
                    className="min-h-[44px] flex-1 sm:flex-none px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    Clear
                  </button>

                  <button
                    type="submit"
                    aria-label={
                      loading ? "Updating password" : "Update password"
                    }
                    disabled={loading}
                    className="min-h-[44px] flex-1 sm:flex-none px-6 py-2.5 text-sm font-semibold text-white bg-slate-800 rounded-md hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-700 disabled:opacity-60 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
                  >
                    {loading && (
                      <span
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                        aria-hidden="true"
                      />
                    )}

                    {loading ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChangePassword;
