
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

const DisclosureDetailPage = () => {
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

  const [formData, setFormData] = useState({
    name: "",
    sort_order: 0,
    status: "1",
  });

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch disclosure details
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      const res = await masterService.getDisclosures();

      setApiData(Array.isArray(res?.data) ? res.data : []);
    } catch (error) {
      notify.error("Failed to load disclosure details");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, perPage, selectedFilter]);

  // Open Add/Edit modal
  const handleOpenModal = (row = null) => {
    if (row) {
      setEditId(row.id);

      setFormData({
        name: row.name || "",
        sort_order: row.sort_order ?? 0,
        status: String(row.status ?? "1"),
      });
    } else {
      setEditId(null);

      setFormData({
        name: "",
        sort_order: 0,
        status: "1",
      });
    }

    setShowModal(true);
  };

  // Close modal
  const handleCloseModal = () => {
    if (formLoading) return;

    setShowModal(false);
    setEditId(null);

    setFormData({
      name: "",
      sort_order: 0,
      status: "1",
    });
  };

  // Create / Update disclosure detail
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formLoading) return;

    const disclosureName = formData.name.trim();

    if (!disclosureName) {
      notify.warning("Please enter disclosure name");
      return;
    }

    const payload = {
      name: disclosureName,
      sort_order:
        formData.sort_order === "" ? 0 : Number(formData.sort_order),
      status: formData.status,
    };

    try {
      setFormLoading(true);

      if (editId !== null) {
        await masterService.updateDisclosure(editId, payload);
        notify.success("Disclosure detail updated successfully!");
      } else {
        await masterService.createDisclosure(payload);
        notify.success("Disclosure detail created successfully!");
      }

      setShowModal(false);
      setEditId(null);

      setFormData({
        name: "",
        sort_order: 0,
        status: "1",
      });

      await fetchData();
    } catch (err) {
      notify.error(err.response?.data?.message || "Operation failed");
    } finally {
      setFormLoading(false);
    }
  };

  // Delete single disclosure detail
  const handleDeleteClick = (id) => {
    confirm({
      title: "Delete Confirmation",
      icon: <ExclamationCircleOutlined />,
      content: "Are you sure you want to delete this disclosure detail?",
      okText: "Yes, Delete",
      okType: "danger",

      async onOk() {
        try {
          setLoading(true);

          await masterService.deleteDisclosures([id]);

          notify.success("Disclosure detail deleted successfully!");

          setSelectedIds((prev) =>
            prev.filter((selectedId) => selectedId !== id),
          );

          await fetchData();
        } catch (error) {
          notify.error("Delete failed");
          setLoading(false);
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

      async onOk() {
        try {
          setLoading(true);

          await masterService.deleteDisclosures(idsToDelete);

          notify.success("Records deleted successfully!");

          setSelectedIds((prev) =>
            prev.filter((id) => !idsToDelete.includes(id)),
          );

          await fetchData();
        } catch (error) {
          notify.error("Delete failed");
          setLoading(false);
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

      await masterService.changeDisclosureStatus(id, newStatus);

      notify.success("Status updated!");

      await fetchData();
    } catch (error) {
      notify.error("Failed to update status");
    } finally {
      setStatusLoadingId(null);
    }
  };

  // Filter data
  const filteredData = useMemo(() => {
    const term = debouncedSearch.toLowerCase().trim();

    let result = Array.isArray(apiData) ? [...apiData] : [];

    if (term) {
      result = result.filter((item) =>
        String(item.name || "")
          .toLowerCase()
          .includes(term),
      );
    }

    if (selectedFilter) {
      result = result.filter(
        (item) =>
          String(item.status) === (selectedFilter === "Active" ? "1" : "0"),
      );
    }

    return result.map((item, index) => ({
      ...item,
      sr: index + 1,
    }));
  }, [apiData, selectedFilter, debouncedSearch]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));

  const startIndex = (currentPage - 1) * perPage;

  const paginatedData = useMemo(
    () => filteredData.slice(startIndex, startIndex + perPage),
    [filteredData, startIndex, perPage],
  );

  // Correct page when records are deleted
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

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

  // Current page selection
  const pageIds = paginatedData.map((item) => item.id);

  const isAllSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const handleSelectAll = (checked) => {
    setSelectedIds((prev) => {
      if (checked) {
        return [...new Set([...prev, ...pageIds])];
      }

      return prev.filter((id) => !pageIds.includes(id));
    });
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((selectedId) => selectedId !== id)
        : [...prev, id],
    );
  };

  const gridTemplate = "grid-cols-[50px_60px_1fr_1fr_100px_100px]";

  return (
    <div className="bg-white app_card rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-bold text-[#1b2a5e]">
            Disclosure Detail Management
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
              placeholder="Search Disclosure Detail..."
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
              disabled={selectedIds.length === 0}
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
              <span className="sr-only">Loading disclosure details...</span>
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
              const disclosureName = item.name || "Unnamed disclosure";

              return (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-2">
                    <input
                      type="checkbox"
                      id={`disclosure-mobile-checkbox-${item.id}`}
                      aria-label={`Select disclosure ${disclosureName}, row ${startIndex + index + 1}`}
                      className="h-4 w-4 rounded accent-blue-900"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => handleSelectOne(item.id)}
                    />

                    <h4 className="font-bold text-gray-800 truncate flex-1">
                      <TextHighlighter
                        text={disclosureName}
                        search={debouncedSearch}
                      />
                    </h4>
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500 font-medium">
                      Sort Order:
                    </span>

                    <span className="text-gray-800 font-semibold">
                      {item.sort_order ?? "N/A"}
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t">
                    <button
                      type="button"
                      disabled={statusLoadingId === item.id}
                      onClick={() => handleStatusToggle(item.id, item.status)}
                      aria-label={`Change status for disclosure ${disclosureName}`}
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
                        aria-label={`Edit disclosure ${disclosureName}`}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit size={14} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteClick(item.id)}
                        aria-label={`Delete disclosure ${disclosureName}`}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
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
                        id="disclosure-select-all"
                        aria-label="Select all disclosure details on this page"
                        title="Select all disclosure details on this page"
                        className="h-4 w-4 rounded accent-blue-900"
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        checked={isAllSelected}
                      />
                    </div>

                    <div className="text-left">SR NO</div>
                    <div className="text-left pl-2">Name</div>
                    <div className="text-left pl-2">Sort Order</div>
                    <div className="text-center">Status</div>
                    <div className="text-center">Action</div>
                  </ListHeader>
                ),

                rows:
                  paginatedData.length > 0
                    ? paginatedData.map((item, index) => {
                        const disclosureName = item.name || "Unnamed disclosure";

                        return (
                          <ListRow
                            key={item.id}
                            columns={gridTemplate}
                            className={`bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-none py-2 items-center ${
                              selectedIds.includes(item.id) ? "bg-blue-50/50" : ""
                            }`}
                          >
                            <span className="flex justify-center">
                              <input
                                type="checkbox"
                                id={`disclosure-desktop-checkbox-${item.id}`}
                                aria-label={`Select disclosure ${disclosureName}, row ${startIndex + index + 1}`}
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
                                text={String(item.name || "")}
                                search={debouncedSearch}
                              />
                            </span>

                            <span className="text-left pl-2 text-gray-700 text-[13px]">
                              {item.sort_order ?? "N/A"}
                            </span>

                            <span className="flex justify-center">
                              <button
                                type="button"
                                disabled={statusLoadingId === item.id}
                                onClick={() =>
                                  handleStatusToggle(item.id, item.status)
                                }
                                aria-label={`Change status for disclosure ${disclosureName}`}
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
                                  aria-label={`Edit disclosure ${disclosureName}`}
                                  className="text-blue-600 hover:text-blue-800 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                                >
                                  <Edit size={16} aria-hidden="true" />
                                </button>
                              </Tooltip>

                              <Tooltip title="Delete">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteClick(item.id)}
                                  aria-label={`Delete disclosure ${disclosureName}`}
                                  className="text-red-600 hover:text-red-800 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600"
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
        title={
          editId !== null
            ? "Edit Disclosure Detail"
            : "Add Disclosure Detail"
        }
        footer={null}
        closable={!formLoading}
        maskClosable={!formLoading}
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* Disclosure Name */}
          <div>
            <label
              htmlFor="disclosure-name"
              className="block text-sm font-medium mb-1"
            >
              Disclosure Name <span className="text-red-500">*</span>
            </label>

            <input
              id="disclosure-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              required
              disabled={formLoading}
              placeholder="Enter disclosure name"
              className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Sort Order */}
          <div>
            <label
              htmlFor="disclosure-sort-order"
              className="block text-sm font-medium mb-1"
            >
              Sort Order
            </label>

            <input
              id="disclosure-sort-order"
              type="number"
              name="sort_order"
              min="0"
              value={formData.sort_order}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  sort_order: e.target.value,
                }))
              }
              disabled={formLoading}
              className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Status */}
          <div>
            <label
              htmlFor="disclosure-status"
              className="block text-sm font-medium mb-1"
            >
              Status <span className="text-red-500">*</span>
            </label>

            <select
              id="disclosure-status"
              name="status"
              value={formData.status}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  status: e.target.value,
                }))
              }
              disabled={formLoading}
              className="w-full border p-2 rounded bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={formLoading}
              className="px-4 py-2 border rounded text-sm disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={formLoading}
              className="flex items-center gap-2 px-4 py-2 bg-[#1b2a5e] text-white rounded text-sm hover:bg-blue-800 disabled:opacity-60"
            >
              {formLoading && (
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}

              {formLoading
                ? "Saving..."
                : editId !== null
                  ? "Update"
                  : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DisclosureDetailPage;
