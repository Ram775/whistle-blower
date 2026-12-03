
import {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { Plus, Edit, Trash2, Loader2 } from "lucide-react";
import { Tooltip, Modal } from "antd";
import { ExclamationCircleOutlined } from "@ant-design/icons";
import { notify } from "../../../utils/notify";

import ListTable from "../../../components/ui/ListTable";
import ListHeader from "../../../components/ui/ListHeader";
import ListRow from "../../../components/ui/ListRow";
import ListPagination from "../../../components/ui/ListPagination";
import TableFilters from "../../../components/ui/TableFilters";
import TextHighlighter from "../../../components/ui/TextHighlighter";
import { masterService } from "../../../services/masterService";

const { confirm } = Modal;

const initialFormData = {
  name: "",
  sort_order: 0,
  status: "1",
};

const CountryPage = () => {
  const [apiData, setApiData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [statusLoadingId, setStatusLoadingId] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [perPage, setPerPage] = useState(10);

  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(initialFormData);

  const selectAllRef = useRef(null);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch countries
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      const res = await masterService.getCountries();

      setApiData(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to load countries"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset form
  const resetForm = () => {
    setEditId(null);
    setFormData({ ...initialFormData });
  };

  // Open modal
  const handleOpenModal = (row = null) => {
    if (row) {
      setEditId(row.id);

      setFormData({
        name: row.name || "",
        sort_order: row.sort_order ?? 0,
        status: String(row.status),
      });
    } else {
      resetForm();
    }

    setShowModal(true);
  };

  // Close modal
  const handleCloseModal = () => {
    if (formLoading) return;

    setShowModal(false);
    resetForm();
  };

  // Create / Update country
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formLoading) return;

    const payload = {
      name: formData.name.trim(),
      sort_order: Number(formData.sort_order) || 0,
      status: formData.status,
    };

    if (!payload.name) {
      notify.warning("Please enter country name.");
      return;
    }

    try {
      setFormLoading(true);

      if (editId) {
        await masterService.updateCountry(editId, payload);
        notify.success("Country updated successfully!");
      } else {
        await masterService.createCountry(payload);
        notify.success("Country created successfully!");
      }

      setShowModal(false);
      resetForm();

      await fetchData();
    } catch (error) {
      notify.error(error.response?.data?.message || "Operation failed");
    } finally {
      setFormLoading(false);
    }
  };

  // Delete single country
  const handleDeleteClick = (id) => {
    confirm({
      title: "Delete Confirmation",
      icon: <ExclamationCircleOutlined />,
      content: "Are you sure you want to delete this country?",
      okText: "Yes, Delete",
      cancelText: "Cancel",
      okType: "danger",

      async onOk() {
        try {
          setLoading(true);

          await masterService.deleteCountries([id]);

          setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));

          notify.success("Country deleted successfully!");

          await fetchData();
        } catch (error) {
          notify.error(error.response?.data?.message || "Delete failed");
          throw error;
        }
      },
    });
  };

  // Bulk delete
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      notify.warning("Please select at least one record.");
      return;
    }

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

          await masterService.deleteCountries(idsToDelete);

          setSelectedIds((prev) =>
            prev.filter((id) => !idsToDelete.includes(id))
          );

          notify.success("Records deleted successfully!");

          await fetchData();
        } catch (error) {
          notify.error(error.response?.data?.message || "Delete failed");
          throw error;
        }
      },
    });
  };

  // Status toggle
  const handleStatusToggle = async (id, currentStatus) => {
    if (statusLoadingId !== null) return;

    const newStatus = String(currentStatus) === "1" ? "0" : "1";

    try {
      setStatusLoadingId(id);

      await masterService.changeCountryStatus(id, newStatus);

      setApiData((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: newStatus } : item
        )
      );

      notify.success("Status updated!");
    } catch (error) {
      notify.error(
        error.response?.data?.message || "Failed to update status"
      );
    } finally {
      setStatusLoadingId(null);
    }
  };

  // Filter data
  const filteredData = useMemo(() => {
    const term = debouncedSearch.toLowerCase().trim();

    let result = [...apiData];

    if (term) {
      result = result.filter((item) =>
        String(item.name || "").toLowerCase().includes(term)
      );
    }

    if (selectedFilter) {
      result = result.filter(
        (item) =>
          String(item.status) === (selectedFilter === "Active" ? "1" : "0")
      );
    }

    return result;
  }, [apiData, selectedFilter, debouncedSearch]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, perPage, selectedFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));

  // Correct current page if records are deleted
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * perPage;

  const paginatedData = useMemo(() => {
    return filteredData
      .slice(startIndex, startIndex + perPage)
      .map((item, index) => ({
        ...item,
        sr: startIndex + index + 1,
      }));
  }, [filteredData, startIndex, perPage]);

  // Visible pagination buttons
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

  // Select / deselect individual record
  const handleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((itemId) => itemId !== id)
        : [...prev, id]
    );
  };

  // Select / deselect current page
  const isAllSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedIds.includes(item.id));

  const isSomeSelected =
    paginatedData.some((item) => selectedIds.includes(item.id)) &&
    !isAllSelected;

  // Native indeterminate checkbox state
  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = isSomeSelected;
    }
  }, [isSomeSelected]);

  const handleSelectAll = (checked) => {
    const currentPageIds = paginatedData.map((item) => item.id);

    setSelectedIds((prev) => {
      if (checked) {
        return [...new Set([...prev, ...currentPageIds])];
      }

      return prev.filter((id) => !currentPageIds.includes(id));
    });
  };

  const gridTemplate = "grid-cols-[50px_60px_1fr_1fr_100px_100px]";

  return (
    <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-bold text-[#1b2a5e]">
            Country Management
          </h2>
        </div>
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
              placeholder="Search Country..."
              showExportExcel={false}
              showExportPDF={false}
              loading={loading}
              hasData={filteredData.length > 0}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={selectedIds.length === 0 || loading}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white border border-gray-200 rounded px-4 py-2 shadow-sm text-sm font-semibold text-gray-700 hover:bg-red-50 hover:border-red-300 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
              {selectedIds.length > 0 && ` (${selectedIds.length})`}
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              disabled={formLoading}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#1b2a5e] text-white rounded px-4 py-2 shadow-sm text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-800 focus-visible:ring-offset-2"
            >
              <Plus size={16} aria-hidden="true" />
              Add New
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden relative min-h-[300px]">
          {loading && (
            <div
              className="absolute inset-0 flex items-center justify-center bg-white/60 z-10"
              role="status"
              aria-live="polite"
              aria-label="Loading countries"
            >
              <Loader2
                className="animate-spin text-[#1b2a5e]"
                size={32}
                aria-hidden="true"
              />
            </div>
          )}

          {/* Mobile View */}
          <div className="block lg:hidden space-y-4 p-1">
            {paginatedData.length === 0 && !loading && (
              <div className="p-10 text-center text-gray-600 font-medium bg-white rounded-xl border border-dashed border-gray-300">
                No records found
              </div>
            )}

            {paginatedData.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center gap-3 border-b border-gray-100 pb-2">
                  <input
                    type="checkbox"
                    id={`mobile-country-select-${item.id}`}
                    aria-label={`Select ${item.name}`}
                    className="h-4 w-4 shrink-0 rounded accent-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => handleSelectRow(item.id)}
                  />

                  <h3 className="font-bold text-gray-800 truncate flex-1">
                    {item.sr}. {item.name}
                  </h3>
                </div>

                <div className="flex justify-between text-xs">
                  <span className="text-gray-600 font-medium">
                    Sort Order:
                  </span>
                  <span className="text-gray-800 font-semibold">
                    {item.sort_order}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => handleStatusToggle(item.id, item.status)}
                    disabled={statusLoadingId !== null}
                    aria-label={`Change ${item.name} status. Current status: ${
                      String(item.status) === "1" ? "Active" : "Inactive"
                    }`}
                    className={`px-3 py-1 rounded text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 ${
                      String(item.status) === "1"
                        ? "bg-green-100 text-green-900"
                        : "bg-red-100 text-red-900"
                    }`}
                  >
                    {statusLoadingId === item.id
                      ? "Updating..."
                      : String(item.status) === "1"
                        ? "Active"
                        : "Inactive"}
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenModal(item)}
                      className="inline-flex items-center justify-center min-h-9 min-w-9 p-1.5 text-blue-800 hover:bg-blue-50 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                      aria-label={`Edit ${item.name}`}
                      title="Edit"
                    >
                      <Edit size={16} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteClick(item.id)}
                      className="inline-flex items-center justify-center min-h-9 min-w-9 p-1.5 text-red-700 hover:bg-red-50 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
                      aria-label={`Delete ${item.name}`}
                      title="Delete"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop View */}
          <div className="hidden lg:block w-full">
            <ListTable columns={gridTemplate}>
              {{
                header: (
                  <ListHeader className="bg-[#d2dfff] text-[#1b2a5e] rounded-none border-none py-2 uppercase text-[12px] font-bold">
                    <div className="text-center">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        id="desktop-select-all-countries"
                        aria-label="Select all countries on this page"
                        className="h-4 w-4 rounded accent-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        checked={isAllSelected}
                        disabled={paginatedData.length === 0}
                      />
                    </div>

                    <div className="text-left">SR NO</div>
                    <div className="text-left pl-2">Country Name</div>
                    <div className="text-left pl-2">Sort Order</div>
                    <div className="text-center">Status</div>
                    <div className="text-center">Action</div>
                  </ListHeader>
                ),

                rows:
                  paginatedData.length > 0
                    ? paginatedData.map((item) => (
                        <ListRow
                          key={item.id}
                          columns={gridTemplate}
                          className={`bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-none py-2 items-center ${
                            selectedIds.includes(item.id)
                              ? "bg-blue-50/50"
                              : ""
                          }`}
                        >
                          <span className="flex justify-center">
                            <input
                              type="checkbox"
                              id={`desktop-country-select-${item.id}`}
                              aria-label={`Select ${item.name}`}
                              className="h-4 w-4 rounded accent-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                              checked={selectedIds.includes(item.id)}
                              onChange={() => handleSelectRow(item.id)}
                            />
                          </span>

                          <span className="text-left font-medium text-gray-700 text-[13px]">
                            {item.sr}
                          </span>

                          <span className="text-left pl-2 truncate text-gray-700 text-[13px]">
                            <TextHighlighter
                              text={item.name}
                              search={debouncedSearch}
                            />
                          </span>

                          <span className="text-left pl-2 text-gray-700 text-[13px]">
                            {item.sort_order}
                          </span>

                          <span className="flex justify-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusToggle(item.id, item.status)
                              }
                              disabled={statusLoadingId !== null}
                              aria-label={`Change ${item.name} status. Current status: ${
                                String(item.status) === "1"
                                  ? "Active"
                                  : "Inactive"
                              }`}
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 ${
                                String(item.status) === "1"
                                  ? "bg-green-100 text-green-900"
                                  : "bg-red-100 text-red-900"
                              }`}
                            >
                              {statusLoadingId === item.id
                                ? "Updating..."
                                : String(item.status) === "1"
                                  ? "Active"
                                  : "Inactive"}
                            </button>
                          </span>

                          <span className="flex justify-center gap-3">
                            <Tooltip title="Edit">
                              <button
                                type="button"
                                onClick={() => handleOpenModal(item)}
                                aria-label={`Edit ${item.name}`}
                                className="inline-flex items-center justify-center min-h-8 min-w-8 rounded text-blue-800 hover:text-blue-950 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                              >
                                <Edit size={16} aria-hidden="true" />
                              </button>
                            </Tooltip>

                            <Tooltip title="Delete">
                              <button
                                type="button"
                                onClick={() => handleDeleteClick(item.id)}
                                aria-label={`Delete ${item.name}`}
                                className="inline-flex items-center justify-center min-h-8 min-w-8 rounded text-red-700 hover:text-red-900 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
                              >
                                <Trash2 size={16} aria-hidden="true" />
                              </button>
                            </Tooltip>
                          </span>
                        </ListRow>
                      ))
                    : !loading && (
                        <div className="py-10 text-center text-gray-600 italic w-full">
                          No records found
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

      {/* Add / Edit Modal */}
      <Modal
        open={showModal}
        onCancel={handleCloseModal}
        title={editId ? "Edit Country" : "Add Country"}
        footer={null}
        destroyOnClose
        closable={!formLoading}
        maskClosable={!formLoading}
      >
        <form
          onSubmit={handleSubmit}
          className="space-y-4 pt-4"
          aria-label={editId ? "Edit country form" : "Add country form"}
        >
          <div>
            <label
              htmlFor="country-name"
              className="block text-sm font-medium mb-1 text-gray-800"
            >
              Country Name <span className="text-red-700">*</span>
            </label>

            <input
              id="country-name"
              name="countryName"
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              required
              maxLength={100}
              placeholder="Enter country name"
              className="w-full border border-gray-300 p-2 rounded text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
            />
          </div>

          <div>
            <label
              htmlFor="country-sort-order"
              className="block text-sm font-medium mb-1 text-gray-800"
            >
              Sort Order
            </label>

            <input
              id="country-sort-order"
              name="sortOrder"
              type="number"
              min="0"
              value={formData.sort_order}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  sort_order: e.target.value,
                }))
              }
              className="w-full border border-gray-300 p-2 rounded text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
            />
          </div>

          <div>
            <label
              htmlFor="country-status"
              className="block text-sm font-medium mb-1 text-gray-800"
            >
              Status <span className="text-red-700">*</span>
            </label>

            <select
              id="country-status"
              name="status"
              value={formData.status}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  status: e.target.value,
                }))
              }
              className="w-full border border-gray-300 p-2 rounded text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-blue-800"
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={formLoading}
              className="px-4 py-2 border border-gray-300 rounded text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 bg-[#1b2a5e] text-white rounded text-sm flex items-center justify-center gap-2 disabled:opacity-60 hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-800 focus-visible:ring-offset-2"
            >
              {formLoading && (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              )}
              {formLoading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CountryPage;
