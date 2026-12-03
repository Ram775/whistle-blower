import { useState, useMemo, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Plus, Eye, Loader2, Pencil } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { complaintService } from "../../services/complaintService";
import { notify } from "../../utils/notify";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import ListTable from "../../components/ui/ListTable";
import ListHeader from "../../components/ui/ListHeader";
import ListRow from "../../components/ui/ListRow";
import ListPagination from "../../components/ui/ListPagination";
import TableFilters from "../../components/ui/TableFilters";
import TextHighlighter from "../../components/ui/TextHighlighter";
import { Tooltip } from "antd";

const CustomerDashboard = () => {
  const { user } = useAuth();

  const [apiData, setApiData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [selectedFilter, setSelectedFilter] = useState("");

  // Debounced Search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch Complaints
  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);

      const response = await complaintService.getMyComplaints();

      if (response?.status) {
        setApiData(Array.isArray(response.data) ? response.data : []);
      } else {
        setApiData([]);
        notify.error(response?.message || "Failed to load complaints.");
      }
    } catch (error) {
      console.error("Fetch complaints error:", error);
      setApiData([]);
      notify.error(
        error?.response?.data?.message || "Failed to load complaints.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  // Filter Data
  const filteredData = useMemo(() => {
    const term = debouncedSearch?.toLowerCase().trim();

    let result = Array.isArray(apiData) ? [...apiData] : [];

    if (term) {
      result = result.filter((item) =>
        `${item?.complaint_no || ""} ${item?.event || ""} ${
          item?.complaint_date || ""
        } ${item?.complaint_status || ""}`
          .toLowerCase()
          .includes(term),
      );
    }

    if (selectedFilter) {
      result = result.filter(
        (item) => item?.complaint_status === selectedFilter,
      );
    }

    return result.map((item, index) => ({
      ...item,
      sr: index + 1,
    }));
  }, [apiData, selectedFilter, debouncedSearch]);

  // Reset Pagination on Filter Changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, perPage, selectedFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));

  const startIndex = (currentPage - 1) * perPage;

  const paginatedData = useMemo(
    () => filteredData.slice(startIndex, startIndex + perPage),
    [filteredData, startIndex, perPage],
  );

  // Prevent Invalid Current Page
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const visiblePages = useMemo(() => {
    let start = Math.max(1, currentPage - 1);
    let end = Math.min(totalPages, start + 2);

    if (end - start < 2) {
      start = Math.max(1, end - 2);
    }

    const pages = [];

    for (let i = start; i <= end; i++) {
      pages.push(i - 1);
    }

    return pages;
  }, [totalPages, currentPage]);

  // Status Color
  const getStatusColor = (status) => {
    switch (status) {
      case "Disposed":
        return "bg-green-100 text-green-800";

      case "Under Processing":
        return "bg-orange-100 text-orange-800";

      case "Pending":
        return "bg-yellow-100 text-yellow-800";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Excel Export
  const handleExportExcel = () => {
    try {
      if (filteredData.length === 0) {
        notify.warning("No data available to export.");
        return;
      }

      const now = new Date();

      const formattedDate = now.toLocaleDateString("en-GB");

      const formattedTime = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      const generationDateTime = `${formattedDate} ${formattedTime}`;

      const exportData = filteredData.map((item, index) => ({
        "SR No.": index + 1,
        "Complaint No": item?.complaint_no || "---",
        "Vigilance Angle": item?.event || "---",
        Date: item?.complaint_date || "---",
        Status: item?.complaint_status || "---",
      }));

      const worksheet = XLSX.utils.json_to_sheet([]);

      XLSX.utils.sheet_add_aoa(
        worksheet,
        [[`Report Generated On: ${generationDateTime}`]],
        { origin: "A1" },
      );

      XLSX.utils.sheet_add_json(worksheet, exportData, {
        origin: "A3",
      });

      // Auto Column Width
      const headers = Object.keys(exportData[0]);

      worksheet["!cols"] = headers.map((header) => {
        const maxLength = Math.max(
          header.length,
          ...exportData.map((row) => String(row[header] ?? "").length),
        );

        return {
          wch: Math.min(maxLength + 2, 50),
        };
      });

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "My Complaints");

      const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });

      const blob = new Blob([excelBuffer], {
        type: "application/octet-stream",
      });

      const fileDate = now.toISOString().split("T")[0];

      const fileTime = now.toTimeString().split(" ")[0].replace(/:/g, "-");

      saveAs(blob, `My_Complaints_${fileDate}_${fileTime}.xlsx`);

      notify.success("Excel exported successfully!");
    } catch (error) {
      console.error("Export Excel error:", error);
      notify.error("Failed to export Excel.");
    }
  };

  // PDF Export
  const handleExportPDF = () => {
    try {
      if (filteredData.length === 0) {
        notify.warning("No data available to export.");
        return;
      }

      const displayListName = "My Registered Complaints Report";

      const cleanText = (value) => {
        if (value === null || value === undefined || value === "") {
          return "N/A";
        }

        return String(value)
          .replace(/&#13;&#10;/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/&#8220;/g, '"')
          .replace(/&#8221;/g, '"')
          .replace(/&#8217;/g, "'")
          .replace(/<[^>]*>/g, "")
          .trim();
      };

      const hasLongContent = filteredData.some(
        (item) =>
          String(item?.complaint_no || "").length > 30 ||
          String(item?.event || "").length > 30,
      );

      const dynamicOrientation = hasLongContent ? "landscape" : "portrait";

      const doc = new jsPDF({
        orientation: dynamicOrientation,
      });

      const now = new Date();

      const generatedDate = now.toLocaleDateString("en-GB");

      const generatedTime = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const totalRecords = filteredData.length;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(27, 42, 94);

      doc.text(displayListName.toUpperCase(), 14, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);

      const pageWidth = doc.internal.pageSize.getWidth();
      const rightMargin = pageWidth - 14;

      doc.text(`Generated On: ${generatedDate} | ${generatedTime}`, 14, 22);

      doc.text(`Total Records: ${totalRecords}`, rightMargin, 22, {
        align: "right",
      });

      doc.setDrawColor(220, 220, 220);
      doc.line(14, 25, rightMargin, 25);

      const headers = [
        "SR No.",
        "Complaint No",
        "Vigilance Angle",
        "Date",
        "Status",
      ];

      const rows = filteredData.map((item, index) => [
        String(index + 1),
        cleanText(item?.complaint_no),
        cleanText(item?.event),
        cleanText(item?.complaint_date),
        cleanText(item?.complaint_status),
      ]);

      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 30,
        theme: "striped",

        styles: {
          fontSize: dynamicOrientation === "portrait" ? 7.5 : 8.5,
          cellPadding: 2.5,
          overflow: "linebreak",
          valign: "middle",
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },

        headStyles: {
          fillColor: [27, 42, 94],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          halign: "center",
          fontSize: 9,
          cellPadding: 3,
        },

        alternateRowStyles: {
          fillColor: [240, 248, 255],
        },

        didDrawPage: () => {
          const pageHeight = doc.internal.pageSize.getHeight();

          doc.setFontSize(9);
          doc.setTextColor(100, 100, 100);

          doc.text(
            `Page ${doc.internal.getNumberOfPages()}`,
            pageWidth - 25,
            pageHeight - 5,
          );
        },
      });

      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");

      doc.save(`My_Complaints_${year}-${month}-${day}.pdf`);

      notify.success("PDF exported successfully!");
    } catch (error) {
      console.error("Export PDF error:", error);
      notify.error(`Failed to export PDF: ${error.message || "Unknown error"}`);
    }
  };

  const gridTemplate = "grid-cols-[80px_1.8fr_1.6fr_1.4fr_1.2fr_1fr]";

  const fullName = [user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <Helmet>
        <title>My Dashboard | GIC Re Whistle-Blower Portal</title>

        <meta
          name="description"
          content="View, track, search and manage your registered complaints on the GIC Re Whistle-Blower Portal."
        />

        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta name="author" content="GIC Re" />

        <meta
          property="og:title"
          content="My Dashboard | GIC Re Whistle-Blower Portal"
        />
        <meta
          property="og:description"
          content="Track your registered complaints and their current status securely."
        />
        <meta property="og:type" content="website" />
      </Helmet>

      <div className="min-h-screen bg-gray-100">
        <main className="w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Welcome Banner */}
          <div className="bg-gradient-to-r from-[#1b2a5e] to-[#2c428c] rounded p-6 text-white shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold">
                Hello, {fullName || "User"}
              </h2>

              <p className="text-[#d2dfff] text-sm mt-1">
                Track your registered complaints and their real-time status
                here.
              </p>
            </div>

            <Link
              to="/new-complaint"
              className="bg-white text-[#1b2a5e] px-4 py-2 rounded-lg font-bold text-sm flex items-center hover:bg-[#d2dfff] transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New Complaint
            </Link>
          </div>

          {/* Main Card */}
          <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            {/* Card Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <h2 className="text-lg font-bold text-[#1b2a5e]">
                My Registered Complaints
              </h2>
            </div>

            <div className="p-4 md:p-5 flex flex-col gap-4">
              {/* Table Filters */}
              <div className="w-full">
                <TableFilters
                  search={search}
                  setSearch={setSearch}
                  perPage={perPage}
                  setPerPage={setPerPage}
                  setCurrentPage={setCurrentPage}
                  showRoleFilter={true}
                  selectedRole={selectedFilter}
                  setSelectedRole={setSelectedFilter}
                  roles={["Pending", "Under Processing", "Disposed"]}
                  placeholder="Search Complaint No, Vigilance Angle, Date..."
                  showExportExcel={true}
                  showExportPDF={true}
                  onExportExcel={handleExportExcel}
                  onExportPDF={handleExportPDF}
                  loading={loading}
                  hasData={filteredData.length > 0}
                />
              </div>

              {/* Table Container */}
              <div className="overflow-hidden relative min-h-[300px]">
                {loading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-10">
                    <Loader2
                      className="animate-spin text-[#1b2a5e]"
                      size={32}
                    />
                  </div>
                )}

                {/* Desktop Table */}
                <div className="hidden lg:block w-full">
                  <ListTable columns={gridTemplate}>
                    {{
                      header: (
                        <ListHeader className="bg-[#d2dfff] text-[#1b2a5e] rounded-none border-none py-2 uppercase text-[12px] font-bold">
                          <div className="text-center">SR. NO</div>
                          <div className="text-left pl-2">Complaint No</div>
                          <div className="text-left pl-2">Vigilance Angle</div>
                          <div className="text-left pl-2">Date</div>
                          <div className="text-center">Status</div>
                          <div className="text-center">Action</div>
                        </ListHeader>
                      ),

                      rows:
                        paginatedData.length > 0
                          ? paginatedData.map((item) => (
                              <ListRow
                                key={item?.id}
                                columns={gridTemplate}
                                className="bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-none py-2"
                              >
                                <span className="text-center font-medium text-gray-700 text-[13px]">
                                  {item.sr}
                                </span>

                                <span className="text-left pl-2 font-semibold text-[#1b2a5e] truncate text-[13px]">
                                  <TextHighlighter
                                    text={item?.complaint_no || ""}
                                    search={search}
                                  />
                                </span>

                                <Tooltip
                                  title={item?.event || ""}
                                  placement="top"
                                >
                                  <span className="text-left pl-2 truncate text-gray-700 text-[13px] cursor-pointer">
                                    <TextHighlighter
                                      text={item?.event || ""}
                                      search={search}
                                    />
                                  </span>
                                </Tooltip>

                                <span className="text-left pl-2 text-gray-700 text-[13px]">
                                  <TextHighlighter
                                    text={item?.complaint_date || ""}
                                    search={search}
                                  />
                                </span>

                                <span className="flex justify-center">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${getStatusColor(
                                      item?.complaint_status,
                                    )}`}
                                  >
                                    {item?.complaint_status || "Unknown"}
                                  </span>
                                </span>

                                <span className="flex justify-center items-center gap-3">
                                  <Link
                                    to={`/complaint/${item.id}`}
                                    className="text-[#1b2a5e] hover:underline flex items-center gap-1 font-bold text-[11px] uppercase"
                                  >
                                    <Eye size={14} />
                                    View
                                  </Link>

                                  {item?.complaint_status === "Pending" && (
                                    <Link
                                      to={`/complaint/${item.id}/edit`}
                                      className="text-orange-600 hover:text-orange-800 hover:underline flex items-center gap-1 font-bold text-[11px] uppercase"
                                    >
                                      <Pencil size={14} />
                                      Edit
                                    </Link>
                                  )}
                                </span>
                              </ListRow>
                            ))
                          : !loading && (
                              <div className="py-10 text-center text-gray-400 italic w-full">
                                {filteredData.length === 0 && apiData.length > 0
                                  ? "No matching complaints found"
                                  : "No complaints registered yet"}
                              </div>
                            ),
                    }}
                  </ListTable>
                </div>

                {/* Mobile / Tablet Cards */}
                <div className="lg:hidden space-y-3">
                  {paginatedData.length > 0
                    ? paginatedData.map((item) => (
                        <div
                          key={item?.id}
                          className="border border-gray-200 rounded-lg p-3.5 bg-white space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#1b2a5e] min-w-0 truncate">
                              #{item.sr} •{" "}
                              <TextHighlighter
                                text={item?.complaint_no || ""}
                                search={search}
                              />
                            </span>

                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${getStatusColor(
                                item?.complaint_status,
                              )}`}
                            >
                              {item?.complaint_status || "Unknown"}
                            </span>
                          </div>

                          <div className="text-xs text-gray-700 break-words">
                            <span className="font-semibold text-gray-500">
                              Vigilance Angle:{" "}
                            </span>

                            <TextHighlighter
                              text={item?.event || ""}
                              search={search}
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                            <span className="text-xs text-gray-500">
                              <TextHighlighter
                                text={item?.complaint_date || ""}
                                search={search}
                              />
                            </span>

                            <div className="flex items-center gap-3 shrink-0">
                              <Link
                                to={`/complaint/${item.id}`}
                                className="text-[#1b2a5e] hover:underline flex items-center gap-1 font-bold text-[11px] uppercase"
                              >
                                <Eye size={14} />
                                View
                              </Link>

                              {item?.complaint_status === "Pending" && (
                                <Link
                                  to={`/complaint/${item.id}/edit`}
                                  className="text-orange-600 hover:text-orange-800 hover:underline flex items-center gap-1 font-bold text-[11px] uppercase"
                                >
                                  <Pencil size={14} />
                                  Edit
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    : !loading && (
                        <div className="py-10 text-center text-gray-400 italic">
                          {filteredData.length === 0 && apiData.length > 0
                            ? "No matching complaints found"
                            : "No complaints registered yet"}
                        </div>
                      )}
                </div>
              </div>

              {/* Pagination */}
              <ListPagination
                currentPage={currentPage - 1}
                totalPages={totalPages}
                visiblePages={visiblePages}
                onPageChange={(page) => setCurrentPage(page + 1)}
              />
            </div>
          </div>
        </main>
      </div>
    </>
  );
};

export default CustomerDashboard;
