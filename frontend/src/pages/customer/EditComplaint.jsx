import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowLeft,
  Upload,
  X,
  FileCheck,
  Loader2,
  Save,
  Download,
  FileText,
  AlertCircle,
} from "lucide-react";

import { complaintService } from "../../services/complaintService";
import { masterService } from "../../services/masterService";
import toast from "react-hot-toast";

const EditComplaint = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [angles, setAngles] = useState([]);
  const [disclosures, setDisclosures] = useState([]);

  const [formData, setFormData] = useState({
    determinationof_vigilance_angle_id: "",
    disclosure_against: "",
    complaint_description: "",
    remarks: "",
  });

  const [complaintDoc, setComplaintDoc] = useState(null);
  const [existingDoc, setExistingDoc] = useState(null);

  // Fetch Complaint and Master Data
  const fetchData = useCallback(async () => {
    if (!id) {
      setError("Invalid complaint ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [complaintRes, anglesRes, disclosuresRes] = await Promise.all([
        complaintService.getEditComplaint(id),
        masterService.getPublicVigilanceAngles(),
        masterService.getPublicDisclosures(),
      ]);

      // Master Data
      setAngles(Array.isArray(anglesRes?.data) ? anglesRes.data : []);

      setDisclosures(
        Array.isArray(disclosuresRes?.data) ? disclosuresRes.data : [],
      );

      // Complaint Data
      if (!complaintRes?.status || !complaintRes?.data) {
        setError("Complaint details not found.");
        return;
      }

      const c = complaintRes.data;

      // Only Pending Complaints Can Be Edited
      if (Number(c.complaint_status) !== 1) {
        toast.error("Only pending complaints can be modified.");

        navigate("/dashboard", { replace: true });
        return;
      }

      setFormData({
        determinationof_vigilance_angle_id:
          c.determinationof_vigilance_angle_id || "",
        disclosure_against: c.disclosure_against || "",
        complaint_description: c.complaint_description || "",
        remarks: c.remarks || "",
      });

      setExistingDoc(c.complaint_document || null);
    } catch (err) {
      console.error("Fetch complaint error:", err);

      setError(err?.response?.data?.message || "Failed to load complaint.");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle Input Changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle File Selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    // Reset input so the same file can be selected again
    e.target.value = "";

    // File Size Validation
    if (file.size > 1024 * 1024) {
      toast.error("File size must be less than 1MB.");
      return;
    }

    // PDF Validation
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      toast.error("Only PDF files are allowed.");
      return;
    }

    setComplaintDoc(file);
  };

  // Remove Newly Selected Document
  const handleRemoveFile = () => {
    setComplaintDoc(null);
  };

  // Submit Complaint
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    if (
      !formData.determinationof_vigilance_angle_id ||
      !formData.disclosure_against ||
      !formData.complaint_description.trim()
    ) {
      toast.error("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);

      const submitData = new FormData();

      Object.keys(formData).forEach((key) => {
        submitData.append(key, formData[key]);
      });

      if (complaintDoc) {
        submitData.append("complaint_document", complaintDoc);
      }

      const response = await complaintService.updateComplaint(id, submitData);

      if (response?.status) {
        toast.success("Complaint updated successfully!");

        navigate("/dashboard", { replace: true });
      } else {
        toast.error(response?.message || "Failed to update complaint.");
      }
    } catch (err) {
      console.error("Update complaint error:", err);

      toast.error(
        err?.response?.data?.message || "Failed to update complaint.",
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1b2a5e]/20 focus:border-[#1b2a5e] transition-all";

  const labelClass =
    "block text-xs font-bold uppercase tracking-wider text-[#1b2a5e] mb-1.5";

  // Loading State
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#1b2a5e]" />
        <p className="text-sm text-gray-500 font-medium">
          Loading complaint details...
        </p>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 max-w-md w-full text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6 text-red-500" />
          </div>

          <h2 className="text-lg font-bold text-gray-900 mb-2">
            Unable to Load Complaint
          </h2>

          <p className="text-sm text-gray-500 mb-6">{error}</p>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </button>

            <button
              type="button"
              onClick={fetchData}
              className="px-4 py-2.5 rounded-lg bg-[#1b2a5e] text-white text-sm font-semibold hover:bg-[#2c428c]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Edit Complaint | GIC Re Whistle-Blower Portal</title>

        <meta
          name="description"
          content="Edit and update your pending complaint details securely on the GIC Re Whistle-Blower Portal."
        />

        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta name="author" content="GIC Re" />

        <meta
          property="og:title"
          content="Edit Complaint | GIC Re Whistle-Blower Portal"
        />
        <meta
          property="og:description"
          content="Securely update your pending whistleblower complaint details."
        />
        <meta property="og:type" content="website" />
      </Helmet>
      <div className="min-h-screen bg-gray-100 py-5 px-4">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center justify-center gap-2 text-blue-900 px-1 py-2 text-xs font-semibold transition-colors hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="w-full mx-auto bg-white rounded border border-gray-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1b2a5e] to-[#2c428c] px-6 py-5 text-white">
            <h2 className="text-xl font-bold">Edit Complaint</h2>

            <p className="text-xs text-[#d2dfff] mt-1">
              Update your complaint details. Original submission time cannot be
              changed.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Vigilance Angle */}
            <div>
              <label className={labelClass}>
                Vigilance Angle <span className="text-red-500">*</span>
              </label>

              <select
                name="determinationof_vigilance_angle_id"
                value={formData.determinationof_vigilance_angle_id}
                onChange={handleChange}
                required
                disabled={saving}
                className={inputClass}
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
            <div>
              <label className={labelClass}>
                Disclosure Against <span className="text-red-500">*</span>
              </label>

              <select
                name="disclosure_against"
                value={formData.disclosure_against}
                onChange={handleChange}
                required
                disabled={saving}
                className={inputClass}
              >
                <option value="">Select Disclosure Against</option>

                {disclosures.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Complaint Description */}
            <div>
              <label className={labelClass}>
                Complaint Description <span className="text-red-500">*</span>
              </label>

              <textarea
                name="complaint_description"
                value={formData.complaint_description}
                onChange={handleChange}
                required
                disabled={saving}
                rows={4}
                className={`${inputClass} resize-y min-h-[110px]`}
                placeholder="Enter complaint description..."
              />
            </div>

            {/* Remarks */}
            <div>
              <label className={labelClass}>Remarks</label>

              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                disabled={saving}
                rows={2}
                className={`${inputClass} resize-y`}
                placeholder="Enter remarks (optional)..."
              />
            </div>

            {/* Supporting Document */}
            <div>
              <label className={labelClass}>
                Supporting Document (PDF, max 1MB)
              </label>

              {/* Existing Document */}
              {existingDoc && !complaintDoc && (
                <div className="mb-3 flex items-center justify-between gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-5 h-5 text-blue-600 shrink-0" />

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-blue-800">
                        Current Document
                      </p>

                      <p className="text-[11px] text-gray-600 truncate">
                        {existingDoc.split("/").pop()}
                      </p>
                    </div>
                  </div>

                  <a
                    href={`${
                      import.meta.env.VITE_UPLOAD_BASE_URL
                    }/complaintdocument/${encodeURIComponent(
                      existingDoc.split("/").pop(),
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-bold text-xs px-3 py-1.5 rounded bg-white border border-blue-300 hover:bg-blue-50 shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    View / Download
                  </a>
                </div>
              )}

              {/* Upload Option */}
              {!complaintDoc ? (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-[#1b2a5e] rounded-lg p-4 bg-gray-50 hover:bg-[#d2dfff]/20 cursor-pointer transition-colors">
                  <Upload className="w-5 h-5 text-[#1b2a5e] mb-1" />

                  <span className="text-xs font-bold text-[#1b2a5e]">
                    {existingDoc
                      ? "Click to replace with new PDF"
                      : "Click to upload PDF"}
                  </span>

                  <span className="text-[11px] text-gray-500 mt-0.5">
                    PDF only, Max 1MB
                  </span>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    disabled={saving}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#d2dfff]/40 border border-[#1b2a5e]/20 rounded-lg">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileCheck className="w-5 h-5 text-[#1b2a5e] shrink-0" />

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1b2a5e] truncate">
                        {complaintDoc.name}
                      </p>

                      <p className="text-[11px] text-gray-500">
                        {(complaintDoc.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    disabled={saving}
                    aria-label="Remove selected document"
                    className="p-1 text-gray-500 hover:text-red-600 rounded disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                disabled={saving}
                className="inline-flex items-center gap-2 btn_base btn_secondary text-[#1b2a5e] border border-[#1b2a5e]/30 hover:bg-[#d2dfff]/30 font-semibold px-5 py-2.5 rounded-lg text-sm disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex btn_primary btn_base items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default EditComplaint;
