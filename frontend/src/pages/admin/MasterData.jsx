
import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { masterService } from "../../services/masterService";
import { Plus, Edit, Trash2, Loader2 } from "lucide-react";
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

const INITIAL_FORM_DATA = {
  name: "",
  parent_id: "",
  pincode: "",
  sort_order: 0,
  status: "1",
};

const TABS = [
  { key: "countries", label: "Country" },
  { key: "states", label: "State" },
  { key: "districts", label: "District" },
  { key: "cities", label: "City" },
  { key: "vigilance-angles", label: "Event" },
  { key: "disclosure-details", label: "Disclosure Detail" },
];

const MasterData = () => {
  const [searchParams] = useSearchParams();

  const requestedTab = searchParams.get("tab");
  const initialTab = TABS.some((tab) => tab.key === requestedTab)
    ? requestedTab
    : "countries";

  const [activeTab, setActiveTab] = useState(initialTab);

  // Main data.
  const [apiData, setApiData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Parent dropdown data.
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);

  // Table state.
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("");

  // Modal state.
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  const currentTabLabel =
    TABS.find((tab) => tab.key === activeTab)?.label || "Master Data";

  // Keep the selected tab synchronized with the URL.
  useEffect(() => {
    const tabFromUrl = searchParams.get("tab");

    if (tabFromUrl && TABS.some((tab) => tab.key === tabFromUrl)) {
      setActiveTab(tabFromUrl);
    } else if (!tabFromUrl) {
      setActiveTab("countries");
    }
  }, [searchParams]);

  // Debounce search input.
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  // Get the service methods for the active tab.
  const getService = useCallback(() => {
    switch (activeTab) {
      case "countries":
        return {
          list: masterService.getCountries,
          create: masterService.createCountry,
          update: masterService.updateCountry,
          remove: masterService.deleteCountries,
          status: masterService.changeCountryStatus,
        };

      case "states":
        return {
          list: masterService.getStates,
          create: masterService.createState,
          update: masterService.updateState,
          remove: masterService.deleteStates,
          status: masterService.changeStateStatus,
        };

      case "districts":
        return {
          list: masterService.getDistricts,
          create: masterService.createDistrict,
          update: masterService.updateDistrict,
          remove: masterService.deleteDistricts,
          status: masterService.changeDistrictStatus,
        };

      case "cities":
        return {
          list: masterService.getCities,
          create: masterService.createCity,
          update: masterService.updateCity,
          remove: masterService.deleteCities,
          status: masterService.changeCityStatus,
        };

      case "vigilance-angles":
        return {
          list: masterService.getVigilanceAngles,
          create: masterService.createVigilanceAngle,
          update: masterService.updateVigilanceAngle,
          remove: masterService.deleteVigilanceAngles,
          status: masterService.changeVigilanceAngleStatus,
        };

      case "disclosure-details":
        return {
          list: masterService.getDisclosures,
          create: masterService.createDisclosure,
          update: masterService.updateDisclosure,
          remove: masterService.deleteDisclosures,
          status: masterService.changeDisclosureStatus,
        };

      default:
        return null;
    }
  }, [activeTab]);

  // Fetch the current tab data.
  const fetchList = useCallback(async () => {
    const service = getService();

    if (!service) {
      setApiData([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const response = await service.list();
      const records = Array.isArray(response.data) ? response.data : [];

      setApiData(records);

      const validIds = new Set(records.map((item) => item.id));

      setSelectedIds((previous) =>
        previous.filter((id) => validIds.has(id))
      );
    } catch (error) {
      notify.error(
        error.response?.data?.message ||
          `Failed to load ${currentTabLabel}.`
      );
    } finally {
      setLoading(false);
    }
  }, [getService, currentTabLabel]);

  // Fetch parent dropdown data.
  const fetchParentOptions = useCallback(async () => {
    try {
      const [countryResponse, stateResponse, districtResponse] =
        await Promise.all([
          masterService.getCountries(),
          masterService.getStates(),
          masterService.getDistricts(),
        ]);

      setCountries(
        Array.isArray(countryResponse.data) ? countryResponse.data : []
      );

      setStates(
        Array.isArray(stateResponse.data) ? stateResponse.data : []
      );

      setDistricts(
        Array.isArray(districtResponse.data) ? districtResponse.data : []
      );
    } catch (error) {
      notify.error("Failed to load parent dropdown data.");
    }
  }, []);

  // Load data when the active tab changes.
  useEffect(() => {
    setCurrentPage(1);
    setSearch("");
    setDebouncedSearch("");
    setSelectedFilter("");
    setSelectedIds([]);

    fetchList();
  }, [activeTab, fetchList]);

  useEffect(() => {
    fetchParentOptions();
  }, [fetchParentOptions]);

  // Get the display name of a record.
  const getRowName = (item) =>
    item.name ||
    item.state_name ||
    item.district_name ||
    item.city_name ||
    "";

  // Get the parent field for the current tab.
  const getParentField = () => {
    if (activeTab === "states") return "country_id";
    if (activeTab === "districts") return "state_id";
    if (activeTab === "cities") return "district_id";

    return null;
  };

  // Get parent dropdown options for the current tab.
  const getParentOptions = () => {
    if (activeTab === "states") return countries;
    if (activeTab === "districts") return states;
    if (activeTab === "cities") return districts;

    return [];
  };

  // Get the display name for parent dropdown options.
  const getParentOptionName = (item) => {
    if (activeTab === "states") {
      return item.name || item.country_name || "";
    }

    if (activeTab === "districts") {
      return item.state_name || item.name || "";
    }

    if (activeTab === "cities") {
      return item.district_name || item.name || "";
    }

    return "";
  };

  // Get parent dropdown label.
  const getParentLabel = () => {
    if (activeTab === "states") return "Country";
    if (activeTab === "districts") return "State";
    if (activeTab === "cities") return "District";

    return "";
  };

  // Open add/edit modal.
  const handleOpenModal = (row = null) => {
    if (row) {
      setEditId(row.id);

      const parentField = getParentField();

      setFormData({
        name: getRowName(row),
        parent_id: parentField
          ? String(row[parentField] ?? "")
          : "",
        pincode: row.pincode || "",
        sort_order: row.sort_order ?? 0,
        status: String(row.status ?? "1"),
      });
    } else {
      setEditId(null);
      setFormData({ ...INITIAL_FORM_DATA });
    }

    setShowModal(true);
  };

  // Close modal and reset form.
  const handleCloseModal = () => {
    if (isSubmitting) return;

    setShowModal(false);
    setEditId(null);
    setFormData({ ...INITIAL_FORM_DATA });
  };

  // Prepare the API payload according to the active tab.
  const buildPayload = () => {
    const payload = {
      sort_order: formData.sort_order,
      status: formData.status,
    };

    if (activeTab === "states") {
      payload.state_name = formData.name.trim();
      payload.country_id = formData.parent_id;
    } else if (activeTab === "districts") {
      payload.district_name = formData.name.trim();
      payload.state_id = formData.parent_id;
    } else if (activeTab === "cities") {
      payload.city_name = formData.name.trim();
      payload.district_id = formData.parent_id;
      payload.pincode = formData.pincode.trim();
    } else {
      payload.name = formData.name.trim();
    }

    return payload;
  };

  // Submit add/edit form.
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const name = formData.name.trim();

    if (!name) {
      notify.warning(`Please enter ${currentTabLabel.toLowerCase()} name.`);
      return;
    }

    if (activeTab === "states" ||
        activeTab === "districts" ||
        activeTab === "cities") {
      if (!formData.parent_id) {
        notify.warning(`Please select ${getParentLabel().toLowerCase()}.`);
        return;
      }
    }

    if (
      activeTab === "cities" &&
      formData.pincode.trim() &&
      !/^\d{6}$/.test(formData.pincode.trim())
    ) {
      notify.warning("Please enter a valid 6-digit pincode.");
      return;
    }

    const service = getService();

    if (!service) return;

    const payload = buildPayload();

    try {
      setIsSubmitting(true);

      if (editId !== null) {
        await service.update(editId, payload);
        notify.success(`${currentTabLabel} updated successfully.`);
      } else {
        await service.create(payload);
        notify.success(`${currentTabLabel} created successfully.`);
      }

      setShowModal(false);
      setEditId(null);
      setFormData({ ...INITIAL_FORM_DATA });

      await fetchList();
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Operation failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle an individual row.
  const toggleRow = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((selectedId) => selectedId !== id)
        : [...previous, id]
    );
  };

  // Select/deselect records on the current page only.
  const toggleAllOnPage = (checked) => {
    const pageIds = paginatedData.map((item) => item.id);

    setSelectedIds((previous) => {
      if (checked) {
        return [...new Set([...previous, ...pageIds])];
      }

      return previous.filter((id) => !pageIds.includes(id));
    });
  };

  // Delete one record.
  const handleDeleteClick = (id) => {
    const service = getService();

    if (!service) return;

    confirm({
      title: "Delete Confirmation",
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to delete this ${currentTabLabel}?`,
      okText: "Yes, Delete",
      cancelText: "Cancel",
      okType: "danger",

      async onOk() {
        try {
          setLoading(true);

          await service.remove([id]);

          notify.success(`${currentTabLabel} deleted successfully.`);

          setSelectedIds((previous) =>
            previous.filter((selectedId) => selectedId !== id)
          );

          await fetchList();
        } catch (error) {
          notify.error(
            error.response?.data?.message || "Delete failed."
          );
          setLoading(false);
        }
      },
    });
  };

  // Delete selected records.
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      notify.warning("Please select at least one record.");
      return;
    }

    const service = getService();

    if (!service) return;

    const idsToDelete = [...selectedIds];

    confirm({
      title: "Delete Confirmation",
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to delete ${idsToDelete.length} records?`,
      okText: "Yes, Delete",
      cancelText: "Cancel",
      okType: "danger",

      async onOk() {
        try {
          setLoading(true);

          await service.remove(idsToDelete);

          notify.success("Records deleted successfully.");

          setSelectedIds([]);
          await fetchList();
        } catch (error) {
          notify.error(
            error.response?.data?.message || "Delete failed."
          );
          setLoading(false);
        }
      },
    });
  };

  // Change record status.
  const handleStatusToggle = async (id, currentStatus) => {
    const service = getService();

    if (!service) return;

    const newStatus = String(currentStatus) === "1" ? "0" : "1";

    try {
      await service.status(id, newStatus);

      notify.success("Status updated successfully.");

      await fetchList();
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to update status."
      );
    }
  };

  // Filter records.
  const filteredData = useMemo(() => {
    const term = debouncedSearch.toLowerCase().trim();

    let result = [...apiData];

    if (term) {
      result = result.filter((item) =>
        getRowName(item).toLowerCase().includes(term)
      );
    }

    if (selectedFilter === "Active") {
      result = result.filter(
        (item) => String(item.status) === "1"
      );
    } else if (selectedFilter === "Inactive") {
      result = result.filter(
        (item) => String(item.status) === "0"
      );
    }

    return result.map((item, index) => ({
      ...item,
      sr: index + 1,
    }));
  }, [apiData, selectedFilter, debouncedSearch]);

  // Reset page and selection when filters change.
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [debouncedSearch, perPage, selectedFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredData.length / perPage)
  );

  const startIndex = (currentPage - 1) * perPage;

  const paginatedData = useMemo(
    () => filteredData.slice(startIndex, startIndex + perPage),
    [filteredData, startIndex, perPage]
  );

  // Keep pagination within the available page range.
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

  const allOnPageSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) =>
      selectedIds.includes(item.id)
    );

  // Excel export.
  const handleExportExcel = () => {
    try {
      if (filteredData.length === 0) {
        notify.warning("No data available to export.");
        return;
      }

      const now = new Date();

      const generationDateTime = now.toLocaleString("en-GB");

      const exportData = filteredData.map((item) => ({
        "SR No.": item.sr,
        Name: getRowName(item) || "---",
        "Sort Order": item.sort_order ?? "---",
        Status:
          String(item.status) === "1" ? "Active" : "Inactive",
      }));

      const worksheet = XLSX.utils.json_to_sheet([]);

      XLSX.utils.sheet_add_aoa(
        worksheet,
        [[`Report Generated On: ${generationDateTime}`]],
        { origin: "A1" }
      );

      XLSX.utils.sheet_add_json(
        worksheet,
        exportData,
        { origin: "A3" }
      );

      worksheet["!cols"] = Object.keys(exportData[0]).map((key) => {
        const maxLength = Math.max(
          key.length,
          ...exportData.map((row) =>
            String(row[key] ?? "").length
          )
        );

        return { wch: Math.min(maxLength + 2, 50) };
      });

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        currentTabLabel.slice(0, 31)
      );

      const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });

      const blob = new Blob([excelBuffer], {
        type: "application/octet-stream",
      });

      const fileDate = now.toISOString().split("T")[0];
      const fileTime = now
        .toTimeString()
        .split(" ")[0]
        .replace(/:/g, "-");

      saveAs(
        blob,
        `${currentTabLabel}_List_${fileDate}_${fileTime}.xlsx`
      );

      notify.success("Excel exported successfully.");
    } catch (error) {
      console.error("Export Excel error:", error);
      notify.error("Failed to export Excel.");
    }
  };

  // PDF export.
  const handleExportPDF = () => {
    try {
      if (filteredData.length === 0) {
        notify.warning("No data available to export.");
        return;
      }

      const doc = new jsPDF({ orientation: "portrait" });

      const now = new Date();
      const generatedDate = now.toLocaleDateString();
      const generatedTime = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const rightMargin = pageWidth - 14;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(41, 128, 185);

      doc.text(
        `${currentTabLabel} List Report`.toUpperCase(),
        14,
        15
      );

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);

      doc.text(
        `Generated On: ${generatedDate} | ${generatedTime}`,
        14,
        22
      );

      doc.text(
        `Total Records: ${filteredData.length}`,
        rightMargin,
        22,
        { align: "right" }
      );

      doc.setDrawColor(220, 220, 220);
      doc.line(14, 25, rightMargin, 25);

      const headers = [
        "SR No.",
        "Name",
        "Sort Order",
        "Status",
      ];

      const rows = filteredData.map((item, index) => [
        String(index + 1),
        getRowName(item) || "N/A",
        String(item.sort_order ?? "N/A"),
        String(item.status) === "1" ? "Active" : "Inactive",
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
            pageHeight - 5
          );
        },
      });

      const dateStr = now.toISOString().split("T")[0];

      doc.save(`${currentTabLabel}_List_${dateStr}.pdf`);

      notify.success("PDF exported successfully.");
    } catch (error) {
      console.error("Export PDF error:", error);
      notify.error("Failed to export PDF.");
    }
  };

  const gridTemplate =
    "grid-cols-[50px_60px_1fr_100px_100px]";

  const parentOptions = getParentOptions();

  return (
    <div className="master-list-page bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <h2 className="text-lg font-bold text-primary-dark">
          {currentTabLabel} Management
        </h2>
      </div>

      <div className="p-4 md:p-5 flex flex-col gap-4">

        {/* Filters and Actions */}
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
              placeholder={`Search ${currentTabLabel}...`}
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
              onClick={handleBulkDelete}
              disabled={selectedIds.length === 0 || loading}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white border border-gray-200 rounded px-4 py-2 shadow-sm text-sm font-semibold text-gray-600 hover:bg-red-50 hover:border-red-300 hover:text-red-700 whitespace-nowrap transition-all touch-target disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={`Delete ${selectedIds.length} selected records`}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              disabled={loading}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 btn_primary rounded px-4 py-2 shadow-sm text-sm font-semibold whitespace-nowrap touch-target disabled:opacity-50"
              aria-label={`Add new ${currentTabLabel}`}
            >
              <Plus size={16} aria-hidden="true" />
              Add New
            </button>

          </div>
        </div>

        {/* Table Container */}
        <div className="overflow-hidden relative min-h-[300px]">

          {loading && (
            <div
              className="absolute inset-0 flex items-center justify-center bg-white/60 z-10"
              role="status"
              aria-live="polite"
              aria-label={`Loading ${currentTabLabel}`}
            >
              <Loader2
                className="animate-spin text-primary-dark"
                size={32}
                aria-hidden="true"
              />
              <span className="sr-only">Loading...</span>
            </div>
          )}

          {/* Mobile Cards */}
          <div className="block lg:hidden space-y-4 p-1">

            {!loading && paginatedData.length === 0 && (
              <div
                className="p-10 text-center text-gray-500 font-medium bg-white rounded-xl border border-dashed border-gray-300"
                role="status"
              >
                No records found
              </div>
            )}

            {paginatedData.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-4"
              >

                <div className="flex items-center gap-4 border-b border-gray-100 pb-3">

                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded accent-blue-900"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => toggleRow(item.id)}
                    aria-label={`Select ${getRowName(item) || "record"}`}
                  />

                  <span className="overflow-hidden block flex-1">
                    <h3 className="font-bold text-gray-800 truncate">
                      <Tooltip title={getRowName(item)}>
                        <span className="cursor-help">
                          <TextHighlighter
                            text={getRowName(item) || "N/A"}
                            search={debouncedSearch}
                          />
                        </span>
                      </Tooltip>
                    </h3>
                  </span>

                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400 font-bold uppercase tracking-tighter text-[12px]">
                    Status:
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      handleStatusToggle(item.id, item.status)
                    }
                    className={`px-3 py-1 rounded text-xs font-semibold ${
                      String(item.status) === "1"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                    aria-label={`Status is ${
                      String(item.status) === "1" ? "Active" : "Inactive"
                    }. Click to toggle.`}
                  >
                    {String(item.status) === "1" ? "Active" : "Inactive"}
                  </button>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">

                  <button
                    type="button"
                    onClick={() => handleOpenModal(item)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded font-bold text-xs uppercase hover:bg-blue-100 transition-colors touch-target"
                    aria-label={`Edit ${getRowName(item) || "record"}`}
                  >
                    <Edit size={14} aria-hidden="true" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteClick(item.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded font-bold text-xs uppercase hover:bg-red-100 transition-colors touch-target"
                    aria-label={`Delete ${getRowName(item) || "record"}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
                  </button>

                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden lg:block w-full">

            <ListTable columns={gridTemplate}>
              {{
                header: (
                  <ListHeader
                    className="bg-primary-pale text-primary-dark rounded-none border-none py-2 uppercase text-[12px] font-bold"
                    role="row"
                  >

                    <div className="text-center" role="columnheader">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded accent-blue-900"
                        onChange={(e) =>
                          toggleAllOnPage(e.target.checked)
                        }
                        checked={allOnPageSelected}
                        aria-label="Select all records on this page"
                      />
                    </div>

                    <div className="text-left" role="columnheader">
                      Sr No
                    </div>

                    <div className="text-left" role="columnheader">
                      Name
                    </div>

                    <div className="flex justify-center" role="columnheader">
                      Status
                    </div>

                    <div className="flex justify-center" role="columnheader">
                      Action
                    </div>

                  </ListHeader>
                ),

                rows:
                  paginatedData.length > 0 ? (
                    paginatedData.map((item, index) => (
                      <ListRow
                        key={item.id}
                        columns={gridTemplate}
                        className={`bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-none py-2 items-center ${
                          selectedIds.includes(item.id)
                            ? "bg-blue-50/50"
                            : ""
                        }`}
                        role="row"
                      >

                        <span className="flex justify-center" role="cell">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded accent-blue-900"
                            checked={selectedIds.includes(item.id)}
                            onChange={() => toggleRow(item.id)}
                            aria-label={`Select ${getRowName(item) || "record"}`}
                          />
                        </span>

                        <span
                          className="text-left truncate font-medium text-gray-700 text-[13px]"
                          role="cell"
                        >
                          {startIndex + index + 1}
                        </span>

                        <span
                          className="text-left truncate text-gray-700 text-[13px]"
                          role="cell"
                        >
                          <Tooltip title={getRowName(item)}>
                            <span className="cursor-help">
                              <TextHighlighter
                                text={getRowName(item) || "N/A"}
                                search={debouncedSearch}
                              />
                            </span>
                          </Tooltip>
                        </span>

                        <span className="flex justify-center" role="cell">
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusToggle(item.id, item.status)
                            }
                            className={`px-3 py-1 rounded text-[11px] font-semibold ${
                              String(item.status) === "1"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                            aria-label={`Status is ${
                              String(item.status) === "1"
                                ? "Active"
                                : "Inactive"
                            }. Click to toggle.`}
                          >
                            {String(item.status) === "1"
                              ? "Active"
                              : "Inactive"}
                          </button>
                        </span>

                        <span
                          className="flex justify-center gap-3"
                          role="cell"
                        >

                          <Tooltip title="Edit">
                            <button
                              type="button"
                              onClick={() => handleOpenModal(item)}
                              className="master-list-page__icon-btn text-blue-600 hover:text-blue-800"
                              aria-label={`Edit ${getRowName(item) || "record"}`}
                            >
                              <Edit size={16} aria-hidden="true" />
                            </button>
                          </Tooltip>

                          <Tooltip title="Delete">
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(item.id)}
                              className="master-list-page__icon-btn text-red-600 hover:text-red-800"
                              aria-label={`Delete ${getRowName(item) || "record"}`}
                            >
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </Tooltip>

                        </span>

                      </ListRow>
                    ))
                  ) : (
                    !loading && (
                      <div
                        className="py-10 text-center text-gray-400 italic w-full"
                        role="status"
                      >
                        No records found
                      </div>
                    )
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

      {/* Add / Edit Modal */}
      <Modal
        open={showModal}
        onCancel={handleCloseModal}
        title={
          editId !== null
            ? `Edit ${currentTabLabel}`
            : `Add ${currentTabLabel}`
        }
        footer={null}
        closable={!isSubmitting}
        maskClosable={!isSubmitting}
      >
        <form
          onSubmit={handleSubmit}
          className="master-list-page__form space-y-4 pt-4"
          noValidate
        >

          {/* Parent Dropdown */}
          {getParentField() && (
            <div>
              <label
                htmlFor="md_parent_id"
                className="block text-sm font-medium mb-1"
              >
                {getParentLabel()}
                <span className="text-red-500" aria-hidden="true"> *</span>
              </label>

              <select
                id="md_parent_id"
                value={formData.parent_id}
                onChange={(e) =>
                  setFormData((previous) => ({
                    ...previous,
                    parent_id: e.target.value,
                  }))
                }
                required
                disabled={isSubmitting}
                className="form_input"
              >
                <option value="">
                  Select {getParentLabel()}
                </option>

                {parentOptions.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {getParentOptionName(item)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Name */}
          <div>
            <label
              htmlFor="md_name"
              className="block text-sm font-medium mb-1"
            >
              Name
              <span className="text-red-500" aria-hidden="true"> *</span>
            </label>

            <input
              id="md_name"
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData((previous) => ({
                  ...previous,
                  name: e.target.value,
                }))
              }
              required
              maxLength={255}
              disabled={isSubmitting}
              className="form_input"
            />
          </div>

          {/* City Pincode */}
          {activeTab === "cities" && (
            <div>
              <label
                htmlFor="md_pincode"
                className="block text-sm font-medium mb-1"
              >
                Pincode
              </label>

              <input
                id="md_pincode"
                type="text"
                value={formData.pincode}
                onChange={(e) =>
                  setFormData((previous) => ({
                    ...previous,
                    pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                  }))
                }
                maxLength={6}
                inputMode="numeric"
                disabled={isSubmitting}
                className="form_input"
              />
            </div>
          )}

          {/* Sort Order */}
          <div>
            <label
              htmlFor="md_sort_order"
              className="block text-sm font-medium mb-1"
            >
              Sort Order
            </label>

            <input
              id="md_sort_order"
              type="number"
              min="0"
              value={formData.sort_order}
              onChange={(e) =>
                setFormData((previous) => ({
                  ...previous,
                  sort_order: e.target.value,
                }))
              }
              disabled={isSubmitting}
              className="form_input"
              inputMode="numeric"
            />
          </div>

          {/* Status */}
          <div>
            <label
              htmlFor="md_status"
              className="block text-sm font-medium mb-1"
            >
              Status
            </label>

            <select
              id="md_status"
              value={formData.status}
              onChange={(e) =>
                setFormData((previous) => ({
                  ...previous,
                  status: e.target.value,
                }))
              }
              disabled={isSubmitting}
              className="form_input"
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          {/* Modal Actions */}
          <div className="flex justify-end space-x-2 pt-2">

            <button
              type="button"
              onClick={handleCloseModal}
              disabled={isSubmitting}
              className="px-4 py-2 border rounded text-sm hover:bg-gray-50 font-medium touch-target disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn_primary px-4 py-2 rounded text-sm font-medium touch-target flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2 size={15} className="animate-spin" />
              )}

              {isSubmitting ? "Saving..." : "Save"}
            </button>

          </div>
        </form>
      </Modal>

    </div>
  );
};

export default MasterData;
