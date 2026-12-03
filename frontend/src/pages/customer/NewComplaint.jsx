
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  Upload,
  ArrowLeft,
  Mail,
  CheckCircle2,
  Loader2,
  FileCheck,
  X,
  Send,
} from "lucide-react";

import { complaintService } from "../../services/complaintService";
import { masterService } from "../../services/masterService";
import { notify } from "../../utils/notify";
import { useAuth } from "../../context/AuthContext";

const NewComplaint = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const requestLock = useRef(false);

  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

  const [angles, setAngles] = useState([]);
  const [disclosures, setDisclosures] = useState([]);

  const [formData, setFormData] = useState({
    determinationof_vigilance_angle_id: "",
    disclosure_against: "",
    complaint_description: "",
    remarks: "",
  });

  const [complaintDoc, setComplaintDoc] = useState(null);

  // OTP states
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");

  const userEmail = user?.email_id || "";

  // Fetch master data
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        const [disclosureRes, angleRes] = await Promise.all([
          masterService.getPublicDisclosures(),
          masterService.getPublicVigilanceAngles(),
        ]);

        if (!isMounted) return;

        if (disclosureRes?.data) {
          setDisclosures(
            Array.isArray(disclosureRes.data) ? disclosureRes.data : [],
          );
        }

        if (angleRes?.data) {
          setAngles(
            Array.isArray(angleRes.data) ? angleRes.data : [],
          );
        }
      } catch (error) {
        if (isMounted) {
          notify.error("Failed to load form data.");
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle document upload
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      notify.error("Only PDF files are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      notify.error("File size must be less than 1MB.");
      e.target.value = "";
      return;
    }

    setComplaintDoc(file);
  };

  // Send / Resend OTP
  const handleSendOtp = async () => {
    if (requestLock.current) return;

    if (!userEmail) {
      notify.error("Email not found. Please login again.");
      return;
    }

    requestLock.current = true;
    setOtpLoading(true);

    try {
      const response = await complaintService.sendOtp(userEmail);

      if (response?.success) {
        setOtpToken(response.otp_token || "");
        setOtp("");
        setOtpSent(true);

        notify.success("OTP sent to your registered email!");
      } else {
        notify.error(response?.message || "Failed to send OTP.");
      }
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to send OTP.",
      );
    } finally {
      requestLock.current = false;
      setOtpLoading(false);
    }
  };

  // Handle OTP input
  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(value);
  };

  // Submit complaint
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (requestLock.current || loading) return;

    if (!otpSent || !otpToken) {
      notify.error('Please click "Send OTP" first.');
      return;
    }

    if (!otp.trim()) {
      notify.error("Please enter the OTP.");
      return;
    }

    if (otp.length !== 6) {
      notify.error("Please enter a valid 6-digit OTP.");
      return;
    }

    if (!formData.determinationof_vigilance_angle_id) {
      notify.error("Please select a Vigilance Angle.");
      return;
    }

    if (!formData.disclosure_against) {
      notify.error("Please select Disclosure Against.");
      return;
    }

    if (!formData.complaint_description.trim()) {
      notify.error("Please enter Complaint Description.");
      return;
    }

    requestLock.current = true;
    setLoading(true);

    const submitData = new FormData();

    Object.keys(formData).forEach((key) => {
      submitData.append(key, formData[key]);
    });

    submitData.append("otp", otp);
    submitData.append("otp_token", otpToken);

    if (complaintDoc) {
      submitData.append("complaint_document", complaintDoc);
    }

    try {
      const response = await complaintService.submitNewComplaint(submitData);

      if (response?.success) {
        notify.success("Complaint registered successfully!");
        navigate("/dashboard", { replace: true });
      } else {
        notify.error(
          response?.message || "Failed to register complaint.",
        );
      }
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to register complaint.",
      );
    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>New Complaint | GIC Re Whistle-Blower Portal</title>

        <meta
          name="description"
          content="Register and securely submit a new confidential vigilance complaint through the GIC Re Whistle-Blower Portal."
        />

        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta name="author" content="GIC Re" />

        <meta
          property="og:title"
          content="New Complaint | GIC Re Whistle-Blower Portal"
        />

        <meta
          property="og:description"
          content="Submit a confidential vigilance complaint securely through the GIC Re Whistle-Blower Portal."
        />

        <meta property="og:type" content="website" />
      </Helmet>

      <main
        id="main-content"
        className="min-h-screen bg-gray-100 py-4 sm:py-6 lg:py-8 px-3 sm:px-6"
      >
        <div className="w-full max-w-7xl mx-auto space-y-4">

          {/* Back Navigation */}
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1b2a5e] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2a5e]"
          >
            <ArrowLeft
              className="w-4 h-4"
              aria-hidden="true"
              focusable="false"
            />
            <span>Back to Dashboard</span>
          </button>

          {/* Main Card */}
          <div className="w-full bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden">

            {/* Card Header */}
            <div className="bg-gradient-to-r from-[#1b2a5e] to-[#2c428c] px-4 sm:px-6 py-5 text-white">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                Register New Complaint
              </h1>

              <p className="text-xs sm:text-sm text-[#d2dfff] mt-1">
                Submit a confidential vigilance disclosure
              </p>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              aria-label="Register new complaint"
              className="p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6"
            >

              {/* Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">

                {/* Vigilance Angle */}
                <div className="min-w-0">
                  <label
                    htmlFor="determinationof_vigilance_angle_id"
                    className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5"
                  >
                    Vigilance Angle{" "}
                    <span className="text-red-600" aria-hidden="true">*</span>
                    <span className="sr-only">Required</span>
                  </label>

                  <select
                    id="determinationof_vigilance_angle_id"
                    name="determinationof_vigilance_angle_id"
                    value={formData.determinationof_vigilance_angle_id}
                    required
                    onChange={handleChange}
                    disabled={loading}
                    className="w-full min-w-0 px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/30 focus:border-[#1b2a5e] transition-all disabled:opacity-60"
                  >
                    <option value="">Select Vigilance Angle</option>

                    {angles.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Disclosure Against */}
                <div className="min-w-0">
                  <label
                    htmlFor="disclosure_against"
                    className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5"
                  >
                    Disclosure Against{" "}
                    <span className="text-red-600" aria-hidden="true">*</span>
                    <span className="sr-only">Required</span>
                  </label>

                  <select
                    id="disclosure_against"
                    name="disclosure_against"
                    value={formData.disclosure_against}
                    required
                    onChange={handleChange}
                    disabled={loading}
                    className="w-full min-w-0 px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/30 focus:border-[#1b2a5e] transition-all disabled:opacity-60"
                  >
                    <option value="">Select Disclosure Against</option>

                    {disclosures.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Complaint Description */}
              <div>
                <label
                  htmlFor="complaint_description"
                  className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5"
                >
                  Complaint Description{" "}
                  <span className="text-red-600" aria-hidden="true">*</span>
                  <span className="sr-only">Required</span>
                </label>

                <textarea
                  id="complaint_description"
                  name="complaint_description"
                  value={formData.complaint_description}
                  required
                  rows={4}
                  placeholder="Provide detailed facts, dates, and individuals involved in the incident..."
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full min-w-0 px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 placeholder:text-gray-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/30 focus:border-[#1b2a5e] transition-all disabled:opacity-60 resize-y"
                />
              </div>

              {/* Remarks */}
              <div>
                <label
                  htmlFor="remarks"
                  className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5"
                >
                  Additional Remarks{" "}
                  <span className="text-gray-600 font-normal normal-case">
                    (Optional)
                  </span>
                </label>

                <textarea
                  id="remarks"
                  name="remarks"
                  value={formData.remarks}
                  rows={2}
                  placeholder="Any supporting context or additional notes..."
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full min-w-0 px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 placeholder:text-gray-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/30 focus:border-[#1b2a5e] transition-all disabled:opacity-60 resize-y"
                />
              </div>

              {/* Document Upload */}
              <div>
                <div className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5">
                  Supporting Document{" "}
                  <span className="text-gray-600 font-normal normal-case">
                    (PDF only, Optional, Max 1MB)
                  </span>
                </div>

                {!complaintDoc ? (
                  <label
                    htmlFor="complaint_document"
                    className={`flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-[#1b2a5e] rounded-lg p-5 sm:p-6 bg-gray-50 hover:bg-[#d2dfff]/20 transition-all ${
                      loading
                        ? "opacity-60 cursor-not-allowed"
                        : "cursor-pointer"
                    }`}
                  >
                    <Upload
                      className="w-6 h-6 text-[#1b2a5e] mb-1.5"
                      aria-hidden="true"
                      focusable="false"
                    />

                    <span className="text-sm font-semibold text-[#1b2a5e] text-center">
                      Click to upload supporting PDF
                    </span>

                    <span className="text-xs text-gray-600 mt-1 text-center">
                      Only .pdf format is supported
                    </span>

                    <input
                      id="complaint_document"
                      name="complaint_document"
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      disabled={loading}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 px-4 py-3 bg-[#d2dfff]/40 border border-[#1b2a5e]/20 rounded-lg">

                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileCheck
                        className="w-5 h-5 text-[#1b2a5e] shrink-0"
                        aria-hidden="true"
                        focusable="false"
                      />

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1b2a5e] break-all">
                          {complaintDoc.name}
                        </p>

                        <p className="text-xs text-gray-600 mt-0.5">
                          {(complaintDoc.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setComplaintDoc(null)}
                      disabled={loading}
                      className="self-end xs:self-center p-2 text-gray-700 hover:text-red-700 rounded transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2a5e]"
                      title="Remove file"
                      aria-label={`Remove uploaded file ${complaintDoc.name}`}
                    >
                      <X
                        className="w-4 h-4"
                        aria-hidden="true"
                        focusable="false"
                      />
                    </button>
                  </div>
                )}
              </div>

              {/* OTP Verification */}
              <section
                aria-labelledby="email-verification-heading"
                className="bg-[#d2dfff]/30 p-4 sm:p-5 rounded-lg border border-[#1b2a5e]/20 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">

                  <div className="min-w-0">
                    <h2
                      id="email-verification-heading"
                      className="text-sm font-bold text-[#1b2a5e] flex items-center gap-1.5"
                    >
                      <Mail
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                        focusable="false"
                      />

                      <span>Email Verification</span>
                    </h2>

                    <p className="text-xs sm:text-sm text-gray-700 mt-1 break-words">
                      {userEmail
                        ? `Verify your identity via OTP sent to ${userEmail}`
                        : "Verify your registered email address before submitting"}
                    </p>
                  </div>

                  {otpSent && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold text-green-800 bg-green-100 px-2.5 py-1 rounded shrink-0 self-start"
                      role="status"
                    >
                      <CheckCircle2
                        className="w-3.5 h-3.5"
                        aria-hidden="true"
                        focusable="false"
                      />
                      OTP Sent
                    </span>
                  )}
                </div>

                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || loading || !userEmail}
                    aria-busy={otpLoading}
                    className="w-full sm:w-auto inline-flex items-center justify-center btn_base btn_primary gap-2 bg-[#1b2a5e] hover:bg-[#2c428c] text-white font-semibold px-4 py-2.5 rounded-lg text-xs sm:text-sm uppercase tracking-wider transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2a5e]"
                  >
                    {otpLoading ? (
                      <>
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          aria-hidden="true"
                          focusable="false"
                        />
                        <span>Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <Send
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                          focusable="false"
                        />
                        <span>Send Verification OTP</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">

                    <div className="w-full sm:w-auto">
                      <label
                        htmlFor="complaint_otp"
                        className="sr-only"
                      >
                        Enter 6-digit OTP
                      </label>

                      <input
                        id="complaint_otp"
                        name="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="Enter 6-digit OTP"
                        value={otp}
                        onChange={handleOtpChange}
                        maxLength={6}
                        required
                        disabled={loading}
                        className="px-3.5 py-2.5 bg-white border border-gray-300 rounded-lg w-full sm:w-44 text-center text-sm font-bold text-[#1b2a5e] tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/30 focus:border-[#1b2a5e] disabled:opacity-60"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={otpLoading || loading}
                      aria-busy={otpLoading}
                      className="w-full sm:w-auto text-sm font-bold text-[#1b2a5e] hover:underline cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2a5e] py-2"
                    >
                      {otpLoading ? "Resending..." : "Resend OTP"}
                    </button>
                  </div>
                )}
              </section>

              {/* Submit Actions */}
              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-gray-200">

                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  disabled={loading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 btn_base btn_secondary text-[#1b2a5e] border border-[#1b2a5e]/30 hover:bg-[#d2dfff]/30 font-semibold px-5 py-2.5 rounded-lg text-sm disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2a5e]"
                >
                  <ArrowLeft
                    className="w-4 h-4"
                    aria-hidden="true"
                    focusable="false"
                  />
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading || !otpSent || !otpToken}
                  aria-busy={loading}
                  className="w-full sm:w-auto btn_base btn_primary inline-flex items-center justify-center gap-2 bg-[#1b2a5e] hover:bg-[#2c428c] text-white font-bold px-6 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-60 cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2a5e]"
                >
                  {loading ? (
                    <>
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                        focusable="false"
                      />
                      <span>Submitting Complaint...</span>
                    </>
                  ) : (
                    <span>Submit Complaint</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
};

export default NewComplaint;
