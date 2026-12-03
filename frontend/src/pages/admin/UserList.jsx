import { useState, useEffect, useMemo, useCallback } from "react";
import { UserPlus, Edit, Trash2, Loader2, UserX } from "lucide-react";
import { userService } from "../../services/userService";

import { Tooltip, Modal } from "antd";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { notify } from "../../utils/notify";

import ListTable from "../../components/ui/ListTable";
import ListHeader from "../../components/ui/ListHeader";
import ListRow from "../../components/ui/ListRow";
import ListPagination from "../../components/ui/ListPagination";
import TableFilters from "../../components/ui/TableFilters";
import TextHighlighter from "../../components/ui/TextHighlighter";

const { confirm } = Modal;

const initialFormData = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email_id: "",
  mobile_no: "",
  password: "",
  status: "1",
};

const UserList = () => {
  const [apiData, setApiData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [selectedFilter, setSelectedFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(initialFormData);
  const [formLoading, setFormLoading] = useState(false);

  const [statusLoadingId, setStatusLoadingId] = useState(null);

  // Debounced Search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch Users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);

      const response = await userService.getAllUsers();

      if (response?.status && Array.isArray(response?.data)) {
        setApiData(response.data);
      } else {
        setApiData([]);
      }
    } catch (error) {
      console.error("Fetch users error:", error);
      notify.error("Failed to fetch users");
      setApiData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Reset Form
  const resetForm = () => {
    setFormData({ ...initialFormData });
    setEditId(null);
  };

  // Modal Handlers
  const handleOpenModal = async (id = null) => {
    if (formLoading) return;

    if (!id) {
      resetForm();
      setShowModal(true);
      return;
    }

    try {
      setFormLoading(true);
      setEditId(id);

      const res = await userService.getUserById(id);

      if (!res?.data) {
        notify.error("User details not found");
        setEditId(null);
        return;
      }

      setFormData({
        first_name: res.data.first_name || "",
        middle_name: res.data.middle_name || "",
        last_name: res.data.last_name || "",
        email_id: res.data.email_id || "",
        mobile_no: res.data.mobile_no || "",
        password: "",
        status: String(res.data.status ?? "1"),
      });

      setShowModal(true);
    } catch (error) {
      console.error("Get user error:", error);
      notify.error("Failed to load user");
      setEditId(null);
    } finally {
      setFormLoading(false);
    }
  };

  // Modal Close
  const handleCloseModal = () => {
    if (formLoading) return;

    setShowModal(false);
    resetForm();
  };

  // Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formLoading) return;

    try {
      setFormLoading(true);

      const payload = {
        ...formData,
        first_name: formData.first_name.trim(),
        middle_name: formData.middle_name.trim(),
        last_name: formData.last_name.trim(),
        email_id: formData.email_id.trim(),
        mobile_no: formData.mobile_no.trim(),
      };

      if (!payload.first_name || !payload.email_id || !payload.mobile_no) {
        notify.warning("Please fill all required fields");
        return;
      }

      if (editId) {
        if (!payload.password) {
          delete payload.password;
        }

        await userService.updateUser(editId, payload);
        notify.success("User updated successfully!");
      } else {
        await userService.createUser(payload);
        notify.success("User created successfully!");
      }

      setShowModal(false);
      resetForm();

      await fetchUsers();
    } catch (error) {
      console.error("Save user error:", error);
      notify.error(error.response?.data?.message || "Operation failed");
    } finally {
      setFormLoading(false);
    }
  };

  // Status Toggle
  const handleStatusToggle = async (id, currentStatus) => {
    if (statusLoadingId !== null) return;

    const newStatus = String(currentStatus) === "1" ? "0" : "1";

    try {
      setStatusLoadingId(id);

      const response = await userService.changeUserStatus(id, newStatus);

      if (response?.status) {
        notify.success("User status updated!");
        await fetchUsers();
      }
    } catch (error) {
      console.error("Status update error:", error);
      notify.error("Failed to update status");
    } finally {
      setStatusLoadingId(null);
    }
  };

  // Delete / Deactivate Handler
  const handleDeleteClick = (id) => {
    confirm({
      title: "Deactivate User?",
      icon: <ExclamationCircleOutlined />,
      content:
        "Are you sure you want to deactivate this user? They won't be able to login.",
      okText: "Yes, Deactivate",
      okType: "danger",
      cancelText: "Cancel",

      async onOk() {
        try {
          setStatusLoadingId(id);

          await userService.changeUserStatus(id, "0");

          notify.success("User deactivated successfully!");
          await fetchUsers();
        } catch (error) {
          console.error("Deactivate user error:", error);
          notify.error("Operation failed");
        } finally {
          setStatusLoadingId(null);
        }
      },
    });
  };

  // Filter Logic
  const filteredData = useMemo(() => {
    const term = debouncedSearch.toLowerCase();

    let result = [...apiData];

    if (term) {
      result = result.filter((item) =>
        `${item?.full_name ?? ""} ${item?.email_id ?? ""} ${item?.mobile_no ?? ""}`
          .toLowerCase()
          .includes(term),
      );
    }

    if (selectedFilter === "Active") {
      result = result.filter((item) => String(item.status) === "1");
    } else if (selectedFilter === "Inactive") {
      result = result.filter((item) => String(item.status) === "0");
    }

    return result.map((item, index) => ({
      ...item,
      sr: index + 1,
    }));
  }, [apiData, selectedFilter, debouncedSearch]);

  // Reset Page on Filter Changes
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

  // Keep Page Within Available Range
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

  // Excel Export
  const handleExportExcel = () => {
    try {
      if (filteredData.length === 0) {
        return notify.warning("No data available to export.");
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
        "Full Name": item?.full_name || "---",
        Email: item?.email_id || "---",
        Mobile: item?.mobile_no || "---",
        Status: String(item?.status) === "1" ? "Active" : "Inactive",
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

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

      const colWidths = Object.keys(exportData[0]).map((key) => {
        let maxLen = key.length;

        exportData.forEach((row) => {
          const val = String(row[key] ?? "");
          maxLen = Math.max(maxLen, val.length);
        });

        return { wch: Math.min(maxLen, 50) };
      });

      worksheet["!cols"] = colWidths;

      const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });

      const blob = new Blob([excelBuffer], {
        type: "application/octet-stream",
      });

      const fileDate = now.toISOString().split("T")[0];
      const fileTime = now.toTimeString().split(" ")[0].replace(/:/g, "-");

      saveAs(blob, `Users_List_${fileDate}_${fileTime}.xlsx`);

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
        return notify.warning("No data available to export.");
      }

      const displayListName = "Users List Report";

      const cleanText = (value) => {
        if (value === null || value === undefined || value === "") {
          return "N/A";
        }

        return String(value)
          .replace(/<[^>]*>/g, "")
          .trim();
      };

      const doc = new jsPDF({
        orientation: "landscape",
      });

      const now = new Date();

      const generatedDate = now.toLocaleDateString();

      const generatedTime = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(41, 128, 185);

      doc.text(displayListName.toUpperCase(), 14, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);

      const pageWidth = doc.internal.pageSize.getWidth();
      const rightMargin = pageWidth - 14;

      doc.text(`Generated On: ${generatedDate} | ${generatedTime}`, 14, 22);

      doc.text(`Total Records: ${filteredData.length}`, rightMargin, 22, {
        align: "right",
      });

      doc.setDrawColor(220, 220, 220);
      doc.line(14, 25, rightMargin, 25);

      const headers = ["SR No.", "Full Name", "Email", "Mobile", "Status"];

      const rows = filteredData.map((item, index) => [
        (index + 1).toString(),
        cleanText(item?.full_name),
        cleanText(item?.email_id),
        cleanText(item?.mobile_no),
        String(item?.status) === "1" ? "Active" : "Inactive",
      ]);

      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 30,
        theme: "striped",
        styles: {
          fontSize: 9,
          cellPadding: 2.5,
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          halign: "center",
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

      doc.save(`Users_List_${year}-${month}-${day}.pdf`);

      notify.success("PDF exported successfully!");
    } catch (error) {
      console.error("Export PDF error:", error);
      notify.error("Failed to export PDF.");
    }
  };

  const gridTemplate = "grid-cols-[50px_60px_1.5fr_1.5fr_1fr_100px_100px]";

  return (
    <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <h2 className="text-lg font-bold text-[#1b2a5e]">
          Manage Users (Vigilance)
        </h2>
      </div>

      <div className="p-4 md:p-5 flex flex-col gap-4">
        {/* Filters and Add Button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 w-full">
          <div className="w-full md:w-auto flex-1">
            <TableFilters
              search={search}
              setSearch={setSearch}
              perPage={perPage}
              setPerPage={setPerPage}
              setCurrentPage={setCurrentPage}
              showRoleFilter={true}
              selectedRole={selectedFilter}
              setSelectedRole={setSelectedFilter}
              roles={["Active", "Inactive"]}
              placeholder="Search Name, Email, Mobile..."
              showExportExcel={true}
              showExportPDF={true}
              onExportExcel={handleExportExcel}
              onExportPDF={handleExportPDF}
              loading={loading}
              hasData={filteredData.length > 0}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto mt-2 md:mt-0">
            <button
              type="button"
              aria-label="Add new user"
              onClick={() => handleOpenModal()}
              disabled={formLoading}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#1b2a5e] text-white rounded px-4 py-2 shadow-sm text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap transition-all"
            >
              <UserPlus size={16} aria-hidden="true" />
              Add New User
            </button>
          </div>
        </div>

        {/* Table Container */}
        <div className="overflow-hidden relative min-h-[300px]">
          {loading && (
            <div
              className="absolute inset-0 flex items-center justify-center bg-white/60 z-10"
              role="status"
              aria-label="Loading users"
            >
              <Loader2
                className="animate-spin text-[#1b2a5e]"
                size={32}
                aria-hidden="true"
              />
              <span className="sr-only">Loading users...</span>
            </div>
          )}

          {/* Mobile View */}
          <div className="block lg:hidden space-y-4 p-1">
            {!loading && paginatedData.length === 0 && (
              <div className="p-10 text-center text-gray-500 font-medium bg-white rounded-xl border border-dashed border-gray-300">
                No users found.
              </div>
            )}

            {paginatedData.map((item, idx) => (
              <div
                key={item?.id ?? idx}
                className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-4"
              >
                <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-gray-400 block mb-1">
                      {startIndex + idx + 1}
                    </span>

                    <h4 className="font-bold text-gray-800 text-lg break-words">
                      <TextHighlighter
                        text={item?.full_name ?? ""}
                        search={debouncedSearch}
                      />
                    </h4>
                  </div>

                  <button
                    type="button"
                    aria-label={`Change status for ${item?.full_name || "user"}. Current status: ${String(item.status) === "1" ? "Active" : "Inactive"}`}
                    aria-pressed={String(item.status) === "1"}
                    disabled={statusLoadingId !== null}
                    onClick={() => handleStatusToggle(item.id, item.status)}
                    className={`px-3 py-1 rounded text-[11px] font-semibold shrink-0 disabled:opacity-60 ${
                      String(item.status) === "1"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {statusLoadingId === item.id ? (
                      <Loader2
                        size={13}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : String(item.status) === "1" ? (
                      "Active"
                    ) : (
                      "Inactive"
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 text-[12px]">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400 font-bold uppercase tracking-tighter shrink-0">
                      Email:
                    </span>

                    <span className="text-gray-700 truncate text-right">
                      <TextHighlighter
                        text={item?.email_id ?? ""}
                        search={debouncedSearch}
                      />
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400 font-bold uppercase tracking-tighter shrink-0">
                      Mobile:
                    </span>

                    <span className="text-gray-700 truncate text-right">
                      <TextHighlighter
                        text={item?.mobile_no ?? ""}
                        search={debouncedSearch}
                      />
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    aria-label={`Edit ${item?.full_name || "user"}`}
                    onClick={() => handleOpenModal(item.id)}
                    disabled={formLoading || statusLoadingId !== null}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded font-bold text-xs uppercase hover:bg-blue-100 disabled:opacity-60 transition-colors"
                  >
                    <Edit size={14} aria-hidden="true" />
                    Edit
                  </button>

                  <button
                    type="button"
                    aria-label={`Deactivate ${item?.full_name || "user"}`}
                    onClick={() => handleDeleteClick(item.id)}
                    disabled={statusLoadingId !== null}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded font-bold text-xs uppercase hover:bg-red-100 disabled:opacity-60 transition-colors"
                  >
                    <UserX size={14} aria-hidden="true" />
                    Deactivate
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block w-full">
            <ListTable columns={gridTemplate}>
              {{
                header: (
                  <ListHeader className="bg-[#d2dfff] text-[#1b2a5e] rounded-none border-none py-2 uppercase text-[12px] font-bold">
                    <div className="text-center"></div>
                    <div className="text-left">Sr No</div>
                    <div className="text-left">Full Name</div>
                    <div className="text-left">Email</div>
                    <div className="text-left">Mobile</div>
                    <div className="flex justify-center">Status</div>
                    <div className="flex justify-center">Action</div>
                  </ListHeader>
                ),

                rows:
                  paginatedData.length > 0
                    ? paginatedData.map((item, idx) => (
                        <ListRow
                          key={item?.id ?? idx}
                          columns={gridTemplate}
                          className="bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-none py-2 items-center"
                        >
                          <span className="flex justify-center">
                            <div className="w-4 h-4"></div>
                          </span>

                          <span className="text-left font-medium text-gray-700 text-[13px]">
                            {startIndex + idx + 1}
                          </span>

                          <span className="text-left truncate font-semibold text-[#1b2a5e] text-[13px]">
                            <Tooltip title={item?.full_name || ""}>
                              <span className="cursor-help">
                                <TextHighlighter
                                  text={item?.full_name ?? ""}
                                  search={debouncedSearch}
                                />
                              </span>
                            </Tooltip>
                          </span>

                          <span className="text-left truncate text-gray-600 text-[13px]">
                            <Tooltip title={item?.email_id || ""}>
                              <span>
                                <TextHighlighter
                                  text={item?.email_id ?? ""}
                                  search={debouncedSearch}
                                />
                              </span>
                            </Tooltip>
                          </span>

                          <span className="text-left text-gray-600 text-[13px]">
                            <TextHighlighter
                              text={item?.mobile_no ?? ""}
                              search={debouncedSearch}
                            />
                          </span>

                          <span className="flex justify-center">
                            <button
                              type="button"
                              aria-label={`Change status for ${item?.full_name || "user"}. Current status: ${String(item.status) === "1" ? "Active" : "Inactive"}`}
                              aria-pressed={String(item.status) === "1"}
                              disabled={statusLoadingId !== null}
                              onClick={() =>
                                handleStatusToggle(item.id, item.status)
                              }
                              className={`px-3 py-1 rounded text-[11px] font-semibold disabled:opacity-60 ${
                                String(item.status) === "1"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {statusLoadingId === item.id ? (
                                <Loader2
                                  size={13}
                                  className="animate-spin"
                                  aria-hidden="true"
                                />
                              ) : String(item.status) === "1" ? (
                                "Active"
                              ) : (
                                "Inactive"
                              )}
                            </button>
                          </span>

                          <span className="flex justify-center gap-3">
                            <Tooltip title="Edit User">
                              <button
                                type="button"
                                aria-label={`Edit ${item?.full_name || "user"}`}
                                title="Edit User"
                                disabled={
                                  formLoading || statusLoadingId !== null
                                }
                                onClick={() => handleOpenModal(item.id)}
                                className="disabled:opacity-50"
                              >
                                <Edit
                                  size={16}
                                  aria-hidden="true"
                                  className="text-black hover:text-blue-800 cursor-pointer transition-colors"
                                />
                              </button>
                            </Tooltip>

                            <Tooltip title="Deactivate User">
                              <button
                                type="button"
                                aria-label={`Deactivate ${item?.full_name || "user"}`}
                                title="Deactivate User"
                                disabled={statusLoadingId !== null}
                                onClick={() => handleDeleteClick(item.id)}
                                className="disabled:opacity-50"
                              >
                                <Trash2
                                  size={16}
                                  aria-hidden="true"
                                  className="text-black hover:text-red-800 cursor-pointer transition-colors"
                                />
                              </button>
                            </Tooltip>
                          </span>
                        </ListRow>
                      ))
                    : !loading && (
                        <div className="py-10 text-center text-gray-400 italic w-full">
                          No users found.
                        </div>
                      ),
              }}
            </ListTable>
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

      {/* Add / Edit User Modal */}
      <Modal
        open={showModal}
        onCancel={handleCloseModal}
        title={editId ? "Edit User" : "Add New User"}
        footer={null}
        closable={!formLoading}
        maskClosable={!formLoading}
        keyboard={!formLoading}
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="user-first-name"
                className="block text-sm font-medium mb-1"
              >
                First Name *
              </label>
              <input
                id="user-first-name"
                type="text"
                value={formData.first_name}
                onChange={(e) =>
                  setFormData({ ...formData, first_name: e.target.value })
                }
                required
                disabled={formLoading}
                autoComplete="given-name"
                className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="user-middle-name"
                className="block text-sm font-medium mb-1"
              >
                Middle Name
              </label>
              <input
                id="user-middle-name"
                type="text"
                value={formData.middle_name}
                onChange={(e) =>
                  setFormData({ ...formData, middle_name: e.target.value })
                }
                disabled={formLoading}
                autoComplete="additional-name"
                className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="user-last-name"
              className="block text-sm font-medium mb-1"
            >
              Last Name
            </label>
            <input
              id="user-last-name"
              type="text"
              value={formData.last_name}
              onChange={(e) =>
                setFormData({ ...formData, last_name: e.target.value })
              }
              disabled={formLoading}
              autoComplete="family-name"
              className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="user-email"
              className="block text-sm font-medium mb-1"
            >
              Email *
            </label>
            <input
              id="user-email"
              type="email"
              value={formData.email_id}
              onChange={(e) =>
                setFormData({ ...formData, email_id: e.target.value })
              }
              required
              disabled={formLoading}
              autoComplete="email"
              className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="user-mobile"
              className="block text-sm font-medium mb-1"
            >
              Mobile (10 digits) *
            </label>
            <input
              id="user-mobile"
              type="tel"
              value={formData.mobile_no}
              onChange={(e) =>
                setFormData({ ...formData, mobile_no: e.target.value })
              }
              required
              maxLength={10}
              pattern="[0-9]{10}"
              disabled={formLoading}
              autoComplete="tel"
              className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="user-password"
              className="block text-sm font-medium mb-1"
            >
              Password {editId && "(Leave blank to keep current)"}
              {!editId && " *"}
            </label>
            <input
              id="user-password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required={!editId}
              minLength={8}
              disabled={formLoading}
              autoComplete={editId ? "new-password" : "new-password"}
              className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="user-status"
              className="block text-sm font-medium mb-1"
            >
              Status
            </label>
            <select
              id="user-status"
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value })
              }
              disabled={formLoading}
              className="w-full border p-2 rounded focus:ring-1 focus:ring-blue-500 outline-none text-sm"
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              aria-label="Cancel user form"
              onClick={handleCloseModal}
              disabled={formLoading}
              className="px-4 py-2 border rounded text-sm hover:bg-gray-50 font-medium disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              aria-label={
                formLoading
                  ? "Saving user"
                  : editId
                    ? "Update user"
                    : "Create user"
              }
              disabled={formLoading}
              className="px-4 py-2 bg-[#1b2a5e] text-white rounded hover:bg-blue-800 text-sm font-medium disabled:opacity-60 flex items-center gap-2"
            >
              {formLoading && (
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {formLoading
                ? "Please wait..."
                : editId
                  ? "Update User"
                  : "Create User"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default UserList;
