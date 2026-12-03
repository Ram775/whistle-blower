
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

    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6">
      <div className="w-full mx-auto space-y-4">

        {/* Back Navigation */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1b2a5e] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        {/* Main Card */}
        <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden">

          {/* Card Header */}
          <div className="bg-gradient-to-r from-[#1b2a5e] to-[#2c428c] px-6 py-5 text-white">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              Register New Complaint
            </h2>

            <p className="text-xs text-[#d2dfff] mt-0.5">
              Submit a confidential vigilance disclosure
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">

            {/* Dropdowns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5">
                  Vigilance Angle <span className="text-red-500">*</span>
                </label>

                <select
                  name="determinationof_vigilance_angle_id"
                  value={formData.determinationof_vigilance_angle_id}
                  required
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/20 focus:border-[#1b2a5e] transition-all disabled:opacity-60"
                >
                  <option value="">Select Vigilance Angle</option>

                  {angles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5">
                  Disclosure Against <span className="text-red-500">*</span>
                </label>

                <select
                  name="disclosure_against"
                  value={formData.disclosure_against}
                  required
                  onChange={handleChange}
                  disabled={loading}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/20 focus:border-[#1b2a5e] transition-all disabled:opacity-60"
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
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5">
                Complaint Description <span className="text-red-500">*</span>
              </label>

              <textarea
                name="complaint_description"
                value={formData.complaint_description}
                required
                rows={4}
                placeholder="Provide detailed facts, dates, and individuals involved in the incident..."
                onChange={handleChange}
                disabled={loading}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/20 focus:border-[#1b2a5e] transition-all disabled:opacity-60"
              />
            </div>

            {/* Remarks */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5">
                Additional Remarks{" "}
                <span className="text-gray-400 font-normal normal-case">
                  (Optional)
                </span>
              </label>

              <textarea
                name="remarks"
                value={formData.remarks}
                rows={2}
                placeholder="Any supporting context or additional notes..."
                onChange={handleChange}
                disabled={loading}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/20 focus:border-[#1b2a5e] transition-all disabled:opacity-60"
              />
            </div>

            {/* Document Upload */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5">
                Supporting Document{" "}
                <span className="text-gray-400 font-normal normal-case">
                  (PDF only, Optional, Max 1MB)
                </span>
              </label>

              {!complaintDoc ? (
                <label className={`flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-[#1b2a5e] rounded-lg p-5 bg-gray-50 hover:bg-[#d2dfff]/20 transition-all ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}>
                  <Upload className="w-6 h-6 text-[#1b2a5e] mb-1.5" />

                  <span className="text-sm font-semibold text-[#1b2a5e]">
                    Click to upload supporting PDF
                  </span>

                  <span className="text-xs text-gray-500 mt-0.5">
                    Only .pdf format is supported
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    disabled={loading}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between px-4 py-3 bg-[#d2dfff]/40 border border-[#1b2a5e]/20 rounded-lg">

                  <div className="flex items-center gap-2.5 truncate">
                    <FileCheck className="w-5 h-5 text-[#1b2a5e] shrink-0" />

                    <div className="truncate">
                      <p className="text-sm font-semibold text-[#1b2a5e] truncate">
                        {complaintDoc.name}
                      </p>

                      <p className="text-xs text-gray-500">
                        {(complaintDoc.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setComplaintDoc(null)}
                    disabled={loading}
                    className="p-1 text-gray-500 hover:text-red-600 rounded transition-colors cursor-pointer disabled:opacity-50"
                    title="Remove file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* OTP Verification */}
            <div className="bg-[#d2dfff]/30 p-4 sm:p-5 rounded-lg border border-[#1b2a5e]/15 space-y-3">

              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1b2a5e] flex items-center gap-1.5">
                    <Mail className="w-4 h-4" />
                    <span>Email Verification</span>
                  </h3>

                  <p className="text-xs text-gray-600 mt-0.5">
                    {userEmail
                      ? `Verify your identity via OTP sent to ${userEmail}`
                      : "Verify your registered email address before submitting"}
                  </p>
                </div>

                {otpSent && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-100 px-2.5 py-0.5 rounded shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    OTP Sent
                  </span>
                )}
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={otpLoading || loading || !userEmail}
                  className="inline-flex items-center btn_base btn_primary gap-2 bg-[#1b2a5e] hover:bg-[#2c428c] text-white font-semibold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {otpLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Verification OTP</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3 pt-1">

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={handleOtpChange}
                    maxLength={6}
                    required
                    disabled={loading}
                    className="px-3.5 py-2 bg-white border border-gray-300 rounded-lg w-44 text-center text-sm font-bold text-[#1b2a5e] tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/20 focus:border-[#1b2a5e] disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || loading}
                    className="text-xs font-bold text-[#1b2a5e] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {otpLoading ? "Resending..." : "Resend OTP"}
                  </button>
                </div>
              )}
            </div>

            {/* Submit Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-gray-100">

              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                disabled={loading}
                className="inline-flex items-center gap-2 btn_base btn_secondary text-[#1b2a5e] border border-[#1b2a5e]/30 hover:bg-[#d2dfff]/30 font-semibold px-5 py-2.5 rounded-lg text-sm disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading || !otpSent || !otpToken}
                className="w-full sm:w-auto btn_base btn_primary inline-flex items-center justify-center gap-2 bg-[#1b2a5e] hover:bg-[#2c428c] text-white font-bold px-6 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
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
    </div>
     </>
  );
};

export default NewComplaint;
