import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  FileText,
  Clock,
  Download,
  FileDown,
  Loader2,
  ShieldAlert,
  CheckCircle,
} from "lucide-react";
import api from "../../api/axios";
import { complaintService } from "../../services/complaintService";
import { notify } from "../../utils/notify";

const ComplaintView = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [statusData, setStatusData] = useState({
    complaint_status: "",
    comment: "",
  });

  /* ---------- FETCH COMPLAINT ---------- */

  const fetchComplaint = useCallback(async () => {
    if (!id) {
      setComplaint(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await api.get(`/complaints/admin/${id}`);

      if (response?.data?.status) {
        setComplaint(response.data.data);

        setStatusData({
          complaint_status: "",
          comment: "",
        });
      } else {
        setComplaint(null);
        notify.error(response?.data?.message || "Complaint details not found.");
      }
    } catch (error) {
      setComplaint(null);

      notify.error(
        error.response?.data?.message || "Failed to load complaint details",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchComplaint();
  }, [fetchComplaint]);

  /* ---------- STATUS CHANGE ---------- */

  const handleStatusUpdate = async (e) => {
    e.preventDefault();

    if (updateLoading) return;

    const currentStatus = Number(complaint?.complaint_status);
    const nextStatus = Number(statusData.complaint_status);

    // Allow only forward status transitions
    if (
      !(
        (currentStatus === 1 && nextStatus === 2) ||
        (currentStatus === 2 && nextStatus === 3)
      )
    ) {
      notify.error("Invalid status transition.");
      return;
    }

    setUpdateLoading(true);

    try {
      const response = await complaintService.updateComplaintStatus(id, {
        complaint_status: statusData.complaint_status,
        comment: statusData.comment.trim(),
      });

      if (response?.status) {
        notify.success("Status updated successfully!");
        await fetchComplaint();
      } else {
        notify.error(response?.message || "Failed to update status.");
      }
    } catch (error) {
      notify.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdateLoading(false);
    }
  };

  /* ---------- PDF DOWNLOAD ---------- */

  const handleDownloadPdf = async () => {
    if (pdfLoading) return;

    setPdfLoading(true);

    try {
      const response = await api.get(`/complaints/pdf/${id}`, {
        responseType: "blob",
        withCredentials: true,
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      // Detect an API error returned as a blob
      if (blob.type.includes("application/json")) {
        const errorText = await blob.text();
        const errorData = JSON.parse(errorText);

        throw new Error(errorData.message || "Failed to download PDF.");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `complaint-${complaint?.complaint_no || id}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      notify.success("PDF downloaded successfully.");
    } catch (error) {
      notify.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to download PDF.",
      );
    } finally {
      setPdfLoading(false);
    }
  };

  /* ---------- DATE FORMAT ---------- */

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusName = (status) => {
    switch (Number(status)) {
      case 1:
        return "Pending";
      case 2:
        return "Under Processing";
      case 3:
        return "Disposed";
      default:
        return "Unknown";
    }
  };

  /* ---------- LOADING ---------- */

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-[#1b2a5e]">
        <Loader2 className="animate-spin mr-2" size={24} />
        Loading complaint details...
      </div>
    );
  }

  /* ---------- NOT FOUND ---------- */

  if (!complaint) {
    return (
      <div className="p-10 text-center bg-white rounded-lg shadow-sm border border-gray-200">
        <p className="text-red-500 font-bold mb-4">Complaint not found!</p>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1b2a5e] hover:underline"
        >
          <ArrowLeft size={16} />
          Go Back
        </button>
      </div>
    );
  }

  const user = complaint.user || {};
  const disclosure = complaint.disclosureDetail || {};
  const angle = complaint.determinationofvigilanceangle || {};

  const histories = Array.isArray(complaint.complaint_status_history)
    ? complaint.complaint_status_history
    : [];

  const currentStatus = Number(complaint.complaint_status);

  const inputClass =
    "w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all";

  return (
    <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-bold text-[#1b2a5e] tracking-tight">
            Complaint Details
          </h2>

          <p className="text-sm text-[#1b2a5e] font-semibold">
            {complaint.complaint_no || "N/A"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={pdfLoading}
          className="flex btn_base btn_primary items-center justify-center gap-2 bg-red-600 text-white px-5 py-2 rounded hover:bg-red-700 transition-all text-sm font-semibold shadow-sm active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pdfLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Downloading...
            </>
          ) : (
            <>
              <FileDown className="w-4 h-4" />
              Download PDF
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 sm:p-5">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-6">
          {/* COMPLAINT INFORMATION */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <h2 className="text-base font-bold text-[#1b2a5e] mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Complaint Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <span className="text-gray-500 font-medium block mb-1">
                  Vigilance Angle
                </span>

                <span className="font-semibold text-gray-800 bg-slate-50 p-2 rounded block border border-gray-100">
                  {angle.name || "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 font-medium block mb-1">
                  Disclosure Against
                </span>

                <span className="font-semibold text-gray-800 bg-slate-50 p-2 rounded block border border-gray-100">
                  {disclosure.name || "N/A"}
                </span>
              </div>

              <div className="sm:col-span-2">
                <span className="text-gray-500 font-medium block mb-1">
                  Description
                </span>

                <p className="text-gray-800 bg-slate-50 p-3 rounded border border-gray-100 leading-relaxed whitespace-pre-wrap break-words">
                  {complaint.complaint_description || "N/A"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <span className="text-gray-500 font-medium block mb-1">
                  Remarks
                </span>

                <p className="text-gray-800 bg-slate-50 p-3 rounded border border-gray-100 leading-relaxed whitespace-pre-wrap break-words">
                  {complaint.remarks || "N/A"}
                </p>
              </div>

              {complaint.complaint_document && (
                <div className="sm:col-span-2 mt-2 pt-4 border-t border-gray-100">
                  <a
                    href={`${import.meta.env.VITE_UPLOAD_BASE_URL}/complaintdocument/${encodeURIComponent(
                      complaint.complaint_document,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm font-semibold text-[#1b2a5e] hover:text-blue-800 hover:underline bg-blue-50 px-4 py-2 rounded transition-colors border border-blue-100 break-all"
                  >
                    <Download className="w-4 h-4 mr-2 shrink-0" />
                    Download Complaint Document
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* COMPLAINANT INFORMATION */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <h2 className="text-base font-bold text-[#1b2a5e] mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
              <User className="w-5 h-5" />
              Complainant Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <span className="text-gray-500 block mb-1">Full Name</span>

                <span className="font-semibold text-gray-800">
                  {[user.first_name, user.middle_name, user.last_name]
                    .filter(Boolean)
                    .join(" ") || "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">Email Address</span>

                <span className="font-semibold text-gray-800 break-all">
                  {user.email_id || "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">Mobile Number</span>

                <span className="font-semibold text-gray-800">
                  {user.mobile_no || "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">Gender</span>

                <span className="font-semibold text-gray-800">
                  {user.gender || "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">
                  ID Type & Number
                </span>

                <span className="font-semibold text-gray-800 break-all">
                  {user.id_type
                    ? `${user.id_type} - ${user.id_number || ""}`
                    : "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">Date of Birth</span>

                <span className="font-semibold text-gray-800">
                  {user.dob ? formatDate(user.dob) : "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">Eligibility</span>

                <span className="font-semibold text-gray-800">
                  {user.eligibility_of_whistle_blower || "N/A"}
                </span>
              </div>

              <div>
                <span className="text-gray-500 block mb-1">SR Number</span>

                <span className="font-semibold text-gray-800">
                  {user.sr_number || "N/A"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          {/* UPDATE STATUS */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-blue-500" />
              Update Status
            </h2>

            {currentStatus === 3 ? (
              <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
                <p className="text-green-800 font-semibold text-sm flex items-center">
                  <CheckCircle className="w-5 h-5 mr-2 shrink-0" />
                  This complaint has been Disposed. No further updates allowed.
                </p>
              </div>
            ) : currentStatus !== 1 && currentStatus !== 2 ? (
              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
                <p className="text-yellow-800 font-semibold text-sm">
                  This complaint has an unknown status. Status update is
                  unavailable.
                </p>
              </div>
            ) : (
              <form onSubmit={handleStatusUpdate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Next Status
                  </label>

                  <select
                    value={statusData.complaint_status}
                    onChange={(e) =>
                      setStatusData((prev) => ({
                        ...prev,
                        complaint_status: e.target.value,
                      }))
                    }
                    className={inputClass}
                    required
                  >
                    <option value="">Select Next Status</option>

                    {currentStatus === 1 && (
                      <option value="2">Under Processing</option>
                    )}

                    {currentStatus === 2 && <option value="3">Disposed</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Comment / Remarks
                  </label>

                  <textarea
                    value={statusData.comment}
                    onChange={(e) =>
                      setStatusData((prev) => ({
                        ...prev,
                        comment: e.target.value,
                      }))
                    }
                    className={inputClass}
                    rows={3}
                    maxLength={2000}
                    placeholder="Write update remarks..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={updateLoading || !statusData.complaint_status}
                  className="w-full btn_base btn_primary bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:bg-blue-300 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
                >
                  {updateLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Status"
                  )}
                </button>
              </form>
            )}
          </div>

          {/* STATUS HISTORY */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <h2 className="text-base font-bold text-[#1b2a5e] mb-6 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              History Timeline
            </h2>

            <div className="space-y-0">
              {histories.length === 0 && (
                <p className="text-gray-500 text-sm italic">
                  No history available.
                </p>
              )}

              {histories.map((h, idx) => {
                const isLast = idx === histories.length - 1;

                return (
                  <div
                    key={h.id || `${h.complaint_status}-${h.created_at}-${idx}`}
                    className="relative pl-6 pb-6 last:pb-0"
                  >
                    {!isLast && (
                      <div className="absolute top-2 left-[5px] bottom-0 w-0.5 bg-gray-200" />
                    )}

                    <div className="absolute top-1.5 left-0 w-3 h-3 bg-white border-2 border-[#1b2a5e] rounded-full shadow-sm" />

                    <div className="bg-gray-50 rounded p-3 border border-gray-100">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-1">
                        <p className="text-sm font-bold text-[#1b2a5e]">
                          {getStatusName(h.complaint_status)}
                        </p>

                        <span className="text-[10px] font-semibold text-gray-400 bg-white px-2 py-0.5 rounded border border-gray-200 self-start">
                          {formatDate(h.created_at)}
                        </span>
                      </div>

                      <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap break-words">
                        {h.comment || "No remarks provided."}
                      </p>

                      <div className="flex items-center gap-1 mt-2">
                        <User size={12} className="text-gray-400" />

                        <p className="text-[11px] font-medium text-gray-500">
                          By:{" "}
                          {h.User
                            ? `${h.User.first_name || ""} ${h.User.last_name || ""}`.trim() ||
                              "System"
                            : "System"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintView;
