import { useState, useMemo, useEffect, useCallback } from "react";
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
  district_id: "",
  city_name: "",
  pincode: "",
  sort_order: 0,
  status: "1",
};

const CityPage = () => {
  const [apiData, setApiData] = useState([]);
  const [districtOptions, setDistrictOptions] = useState([]);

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

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch cities
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      const res = await masterService.getCities();

      if (res?.data) {
        setApiData(Array.isArray(res.data) ? res.data : []);
      } else {
        setApiData([]);
      }
    } catch (error) {
      console.error("Fetch cities error:", error);
      notify.error("Failed to load cities");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch districts
  const fetchDistricts = useCallback(async () => {
    try {
      const res = await masterService.getDistricts();

      if (res?.data) {
        setDistrictOptions(Array.isArray(res.data) ? res.data : []);
      } else {
        setDistrictOptions([]);
      }
    } catch (error) {
      console.error("Fetch districts error:", error);
      notify.error("Failed to load districts");
    }
  }, []);

  // Initial data loading
  useEffect(() => {
    fetchData();
    fetchDistricts();
  }, [fetchData, fetchDistricts]);

  // Reset form
  const resetForm = () => {
    setEditId(null);
    setFormData({ ...initialFormData });
  };

  // Open add/edit modal
  const handleOpenModal = (row = null) => {
    if (row) {
      const matchedDistrict = districtOptions.find(
        (dist) =>
          String(dist.id) === String(row.district_id) ||
          (dist.district_name || dist.name) === row.district_name,
      );

      setEditId(row.id);

      setFormData({
        district_id: row.district_id
          ? String(row.district_id)
          : matchedDistrict
            ? String(matchedDistrict.id)
            : "",
        city_name: row.city_name || row.name || "",
        pincode: row.pincode || "",
        sort_order: row.sort_order ?? 0,
        status: String(row.status ?? "1"),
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

  // Handle form input
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Create / Update city
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formLoading) return;

    const payload = {
      district_id: formData.district_id,
      city_name: formData.city_name.trim(),
      pincode: formData.pincode.trim(),
      sort_order: Number(formData.sort_order) || 0,
      status: formData.status,
    };

    if (!payload.district_id) {
      return notify.warning("Please select a district.");
    }

    if (!payload.city_name) {
      return notify.warning("Please enter city name.");
    }

    try {
      setFormLoading(true);

      if (editId) {
        await masterService.updateCity(editId, payload);
        notify.success("City updated successfully!");
      } else {
        await masterService.createCity(payload);
        notify.success("City created successfully!");
      }

      setShowModal(false);
      resetForm();

      await fetchData();
    } catch (error) {
      console.error("Save city error:", error);

      notify.error(error?.response?.data?.message || "Operation failed");
    } finally {
      setFormLoading(false);
    }
  };

  // Delete single city
  const handleDeleteClick = (id) => {
    confirm({
      title: "Delete Confirmation",
      icon: <ExclamationCircleOutlined />,
      content: "Are you sure you want to delete this city?",
      okText: "Yes, Delete",
      okType: "danger",
      cancelText: "Cancel",

      async onOk() {
        try {
          setLoading(true);

          await masterService.deleteCities([id]);

          notify.success("City deleted successfully!");

          setSelectedIds((prev) =>
            prev.filter((selectedId) => selectedId !== id),
          );

          await fetchData();
        } catch (error) {
          console.error("Delete city error:", error);

          notify.error(error?.response?.data?.message || "Delete failed");

          throw error;
        }
      },
    });
  };

  // Bulk delete
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      return notify.warning("Please select at least one record.");
    }

    const idsToDelete = [...selectedIds];

    confirm({
      title: "Delete Confirmation",
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to delete ${idsToDelete.length} records?`,
      okText: "Yes, Delete",
      okType: "danger",
      cancelText: "Cancel",

      async onOk() {
        try {
          setLoading(true);

          await masterService.deleteCities(idsToDelete);

          notify.success("Records deleted successfully!");

          setSelectedIds((prev) =>
            prev.filter((id) => !idsToDelete.includes(id)),
          );

          await fetchData();
        } catch (error) {
          console.error("Bulk delete error:", error);

          notify.error(error?.response?.data?.message || "Delete failed");

          throw error;
        }
      },
    });
  };

  // Toggle status
  const handleStatusToggle = async (id, currentStatus) => {
    if (statusLoadingId !== null) return;

    const newStatus = String(currentStatus) === "1" ? "0" : "1";

    try {
      setStatusLoadingId(id);

      await masterService.changeCityStatus(id, newStatus);

      notify.success("Status updated!");

      await fetchData();
    } catch (error) {
      console.error("Change city status error:", error);
      notify.error("Failed to update status");
    } finally {
      setStatusLoadingId(null);
    }
  };

  // Search and filter
  const filteredData = useMemo(() => {
    const term = debouncedSearch.toLowerCase().trim();

    let result = [...apiData];

    if (term) {
      result = result.filter((item) => {
        const searchableText = `
          ${item?.city_name || item?.name || ""}
          ${item?.district_name || ""}
          ${item?.pincode || ""}
          ${item?.sort_order ?? ""}
        `.toLowerCase();

        return searchableText.includes(term);
      });
    }

    if (selectedFilter) {
      const status = selectedFilter === "Active" ? "1" : "0";

      result = result.filter((item) => String(item.status) === status);
    }

    return result.map((item, index) => ({
      ...item,
      sr: index + 1,
    }));
  }, [apiData, selectedFilter, debouncedSearch]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, perPage, selectedFilter]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * perPage;

  const paginatedData = useMemo(
    () => filteredData.slice(startIndex, startIndex + perPage),
    [filteredData, startIndex, perPage],
  );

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

  // Current page selection
  const currentPageIds = paginatedData.map((item) => item.id);

  const isAllSelected =
    currentPageIds.length > 0 &&
    currentPageIds.every((id) => selectedIds.includes(id));

  const handleSelectAll = (checked) => {
    setSelectedIds((prev) => {
      if (checked) {
        return [...new Set([...prev, ...currentPageIds])];
      }

      return prev.filter((id) => !currentPageIds.includes(id));
    });
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((selectedId) => selectedId !== id)
        : [...prev, id],
    );
  };

  const gridTemplate = "grid-cols-[50px_60px_1fr_1fr_110px_100px_100px_100px]";

  return (
    <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-bold text-[#1b2a5e]">City Management</h2>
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
              placeholder="Search City..."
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
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white border border-gray-200 rounded px-4 py-2 shadow-sm text-sm font-semibold text-gray-600 hover:bg-red-50 hover:border-red-300 hover:text-red-700 whitespace-nowrap transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
              {selectedIds.length > 0 && ` (${selectedIds.length})`}
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#1b2a5e] text-white rounded px-4 py-2 shadow-sm text-sm font-semibold hover:bg-blue-800 whitespace-nowrap transition-all"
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
            >
              <Loader2
                className="animate-spin text-[#1b2a5e]"
                size={32}
                aria-hidden="true"
              />
              <span className="sr-only">Loading cities...</span>
            </div>
          )}

          {/* Mobile View */}
          <div className="block lg:hidden space-y-4 p-1">
            {paginatedData.length === 0 && !loading && (
              <div className="p-10 text-center text-gray-500 font-medium bg-white rounded-xl border border-dashed border-gray-300">
                No records found
              </div>
            )}

            {paginatedData.map((item, index) => {
              const cityName = item.city_name || item.name || "City";

              return (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-2">
                    <input
                      type="checkbox"
                      aria-label={`Select city ${cityName}, row ${startIndex + index + 1}`}
                      className="h-4 w-4 rounded accent-blue-900"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleSelectOne(item.id)}
                    />

                    <span className="text-xs text-gray-500 font-semibold">
                      {startIndex + index + 1}.
                    </span>

                    <h4 className="font-bold text-gray-800 truncate flex-1">
                      <TextHighlighter
                        text={cityName}
                        search={debouncedSearch}
                      />
                    </h4>
                  </div>

                  <div className="flex justify-between text-xs gap-3">
                    <span className="text-gray-500 font-medium">
                      District Name:
                    </span>
                    <span className="text-gray-800 font-semibold text-right">
                      {item.district_name || "-"}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs gap-3">
                    <span className="text-gray-500 font-medium">Pincode:</span>
                    <span className="text-gray-800 font-semibold">
                      {item.pincode || "-"}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs gap-3">
                    <span className="text-gray-500 font-medium">
                      Sort Order:
                    </span>
                    <span className="text-gray-800 font-semibold">
                      {item.sort_order ?? 0}
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t">
                    <button
                      type="button"
                      disabled={statusLoadingId === item.id}
                      onClick={() => handleStatusToggle(item.id, item.status)}
                      aria-label={`Change status for city ${cityName}`}
                      aria-pressed={String(item.status) === "1"}
                      className={`px-3 py-1 rounded text-xs font-semibold disabled:opacity-50 ${
                        String(item.status) === "1"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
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
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                        aria-label={`Edit city ${cityName}`}
                        title={`Edit city ${cityName}`}
                      >
                        <Edit size={14} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteClick(item.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600"
                        aria-label={`Delete city ${cityName}`}
                        title={`Delete city ${cityName}`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop View */}
          <div className="hidden lg:block w-full">
            <ListTable columns={gridTemplate}>
              {{
                header: (
                  <ListHeader className="bg-[#d2dfff] text-[#1b2a5e] rounded-none border-none py-2 uppercase text-[12px] font-bold">
                    <div className="text-center">
                      <input
                        type="checkbox"
                        aria-label="Select all cities on this page"
                        title="Select all cities on this page"
                        className="h-4 w-4 rounded accent-blue-900"
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        checked={isAllSelected}
                      />
                    </div>

                    <div className="text-left">SR NO</div>
                    <div className="text-left pl-2">District Name</div>
                    <div className="text-left pl-2">City Name</div>
                    <div className="text-left pl-2">Pincode</div>
                    <div className="text-left pl-2">Sort Order</div>
                    <div className="text-center">Status</div>
                    <div className="text-center">Action</div>
                  </ListHeader>
                ),

                rows:
                  paginatedData.length > 0
                    ? paginatedData.map((item, index) => {
                        const cityName = item.city_name || item.name || "City";

                        return (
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
                                aria-label={`Select city ${cityName}, row ${startIndex + index + 1}`}
                                className="h-4 w-4 rounded accent-blue-900"
                                checked={selectedIds.includes(item.id)}
                                onChange={() => handleSelectOne(item.id)}
                              />
                            </span>

                            <span className="text-left font-medium text-gray-700 text-[13px]">
                              {startIndex + index + 1}
                            </span>

                            <span className="text-left pl-2 truncate text-gray-700 text-[13px]">
                              <TextHighlighter
                                text={item.district_name || ""}
                                search={debouncedSearch}
                              />
                            </span>

                            <span className="text-left pl-2 truncate text-gray-700 text-[13px]">
                              <TextHighlighter
                                text={cityName}
                                search={debouncedSearch}
                              />
                            </span>

                            <span className="text-left pl-2 truncate text-gray-700 text-[13px]">
                              <TextHighlighter
                                text={item.pincode || "-"}
                                search={debouncedSearch}
                              />
                            </span>

                            <span className="text-left pl-2 text-gray-700 text-[13px]">
                              {item.sort_order ?? 0}
                            </span>

                            <span className="flex justify-center">
                              <button
                                type="button"
                                disabled={statusLoadingId === item.id}
                                onClick={() =>
                                  handleStatusToggle(item.id, item.status)
                                }
                                aria-label={`Change status for city ${cityName}`}
                                aria-pressed={String(item.status) === "1"}
                                className={`px-2 py-0.5 rounded text-[11px] font-semibold disabled:opacity-50 ${
                                  String(item.status) === "1"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-red-100 text-red-800"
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
                                  aria-label={`Edit city ${cityName}`}
                                  className="text-blue-600 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                                >
                                  <Edit size={16} aria-hidden="true" />
                                </button>
                              </Tooltip>

                              <Tooltip title="Delete">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteClick(item.id)}
                                  aria-label={`Delete city ${cityName}`}
                                  className="text-red-600 hover:text-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600 rounded"
                                >
                                  <Trash2 size={16} aria-hidden="true" />
                                </button>
                              </Tooltip>
                            </span>
                          </ListRow>
                        );
                      })
                    : !loading && (
                        <div className="py-10 text-center text-gray-400 italic w-full">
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
        title={editId ? "Edit City" : "Add City"}
        footer={null}
        closable={!formLoading}
        maskClosable={!formLoading}
        keyboard={!formLoading}
        destroyOnClose
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* District */}
          <div>
            <label
              htmlFor="city-district"
              className="block text-sm font-medium mb-1"
            >
              District <span className="text-red-500">*</span>
            </label>

            <select
              id="city-district"
              name="district_id"
              value={formData.district_id}
              onChange={handleFormChange}
              required
              disabled={formLoading}
              className="w-full border border-gray-300 p-2 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select District</option>

              {districtOptions.map((dist) => (
                <option key={dist.id} value={String(dist.id)}>
                  {dist.district_name || dist.name}
                </option>
              ))}
            </select>
          </div>

          {/* City Name */}
          <div>
            <label
              htmlFor="city-name"
              className="block text-sm font-medium mb-1"
            >
              City Name <span className="text-red-500">*</span>
            </label>

            <input
              id="city-name"
              type="text"
              name="city_name"
              value={formData.city_name}
              onChange={handleFormChange}
              required
              disabled={formLoading}
              placeholder="Enter city name"
              className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          {/* Pincode */}
          <div>
            <label
              htmlFor="city-pincode"
              className="block text-sm font-medium mb-1"
            >
              Pincode
            </label>

            <input
              id="city-pincode"
              type="text"
              name="pincode"
              value={formData.pincode}
              onChange={handleFormChange}
              disabled={formLoading}
              maxLength={6}
              inputMode="numeric"
              placeholder="Enter pincode"
              className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          {/* Sort Order */}
          <div>
            <label
              htmlFor="city-sort-order"
              className="block text-sm font-medium mb-1"
            >
              Sort Order
            </label>

            <input
              id="city-sort-order"
              type="number"
              name="sort_order"
              value={formData.sort_order}
              onChange={handleFormChange}
              disabled={formLoading}
              min="0"
              className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          {/* Status */}
          <div>
            <label
              htmlFor="city-status"
              className="block text-sm font-medium mb-1"
            >
              Status <span className="text-red-500">*</span>
            </label>

            <select
              id="city-status"
              name="status"
              value={formData.status}
              onChange={handleFormChange}
              disabled={formLoading}
              className="w-full border border-gray-300 p-2 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={formLoading}
              className="px-4 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 bg-[#1b2a5e] text-white rounded text-sm hover:bg-blue-800 disabled:opacity-60 flex items-center gap-2"
            >
              {formLoading && (
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}

              {formLoading ? "Saving..." : editId ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CityPage;
