
import React, { useState, useRef, useEffect } from "react";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronDown,
  Check,
} from "lucide-react";

import { FaFilePdf } from "react-icons/fa6";
import { TbFileTypeXls } from "react-icons/tb";

/**
 * Custom Select Component
 */
const CustomSelect = ({
  label,
  value,
  options = [],
  onChange,
  icon: Icon,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  return (
    <div
      ref={dropdownRef}
      className="relative min-w-[130px] flex-1 sm:flex-none"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{ fontSize: "var(--font-size-goi-p1)" }}
        className={`
          flex w-full items-center justify-between gap-3
          rounded-md border bg-white px-3 py-2
          shadow-sm transition-all duration-200
          focus:outline-none focus:ring-2 focus:ring-blue-500/10
          ${
            isOpen
              ? "border-blue-500 ring-2 ring-blue-500/10"
              : "border-gray-200 hover:border-gray-300"
          }
        `}
      >
        <span className="flex min-w-0 items-center gap-2">
          {Icon && (
            <Icon className="h-4 w-4 shrink-0 text-[#214aab]" />
          )}

          <span className="truncate font-semibold text-gray-700">
            {selectedOption?.label || label}
          </span>
        </span>

        <ChevronDown
          size={15}
          className={`shrink-0 text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-[110] mt-2 max-h-60 w-full min-w-[160px] overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg"
        >
          {options.map((option, index) => {
            const isSelected =
              String(value) === String(option.value);

            return (
              <button
                key={`${option.value}-${index}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                style={{ fontSize: "var(--font-size-goi-p1)" }}
                className={`
                  flex w-full items-center justify-between gap-3
                  px-4 py-2.5 text-left transition-colors
                  ${
                    isSelected
                      ? "bg-blue-50 font-semibold text-[#214aab]"
                      : "text-gray-600 hover:bg-gray-50 hover:text-[#214aab]"
                  }
                `}
              >
                <span className="truncate">{option.label}</span>

                {isSelected && (
                  <Check size={15} className="shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const TableFilters = ({
  search,
  setSearch,
  sort,
  setSort,
  sortOrder,
  setSortOrder,
  perPage,
  setPerPage,
  setCurrentPage,
  sortOptions = [],
  selectedRole,
  setSelectedRole,
  roles = [],
  showSearch = true,
  showRoleFilter = false,
  showSortOrder = false,
  showPerPage = true,
  showExportExcel = false,
  showExportPDF = false,
  onExportExcel,
  onExportPDF,
  loading = false,
  hasData = false,
}) => {
  const isExportDisabled = loading || !hasData;

  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  return (
    <div
      className="flex flex-col items-stretch justify-between gap-3 xl:flex-row xl:items-center"
      style={{ fontSize: "var(--font-size-goi-p1)" }}
    >
      {/* Search */}
      {showSearch && (
        <div className="relative w-full xl:max-w-sm">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            style={{ fontSize: "var(--font-size-goi-p1)" }}
            className="
              w-full rounded-md border border-gray-200
              bg-white py-2.5 pl-10 pr-4 text-gray-700
              shadow-sm outline-none transition-all
              placeholder:text-gray-400
              focus:border-blue-500 focus:ring-2
              focus:ring-blue-500/10
            "
          />
        </div>
      )}

      {/* Filters and Export */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Role Filter */}
        {showRoleFilter && roles?.length > 0 && (
          <CustomSelect
            label="All Roles"
            value={selectedRole}
            options={[
              { label: "All Roles", value: "" },
              ...roles.map((role) => ({
                label: role,
                value: role,
              })),
            ]}
            onChange={(value) => {
              setSelectedRole(value);
              setCurrentPage(1);
            }}
          />
        )}

        {/* Sort Order */}
        {showSortOrder && (
          <CustomSelect
            label="Sort Order"
            icon={ArrowUpDown}
            value={sortOrder}
            options={[
              { label: "Ascending", value: "asc" },
              { label: "Descending", value: "desc" },
            ]}
            onChange={setSortOrder}
          />
        )}

        {/* Per Page */}
        {showPerPage && (
          <CustomSelect
            label="Per Page"
            icon={SlidersHorizontal}
            value={perPage}
            options={[10, 20, 30, 50].map((value) => ({
              label: `${value} Per Page`,
              value,
            }))}
            onChange={(value) => {
              setPerPage(Number(value));
              setCurrentPage(1);
            }}
          />
        )}

        {/* Export Buttons */}
        {(showExportExcel || showExportPDF) && (
          <div className="ml-auto flex items-center gap-2 xl:ml-0">
            {showExportExcel && (
              <button
                type="button"
                disabled={isExportDisabled}
                onClick={onExportExcel}
                title="Download Excel"
                aria-label="Download Excel"
                className="
                  inline-flex h-9 items-center justify-center gap-2
                  rounded-md border border-emerald-200
                  bg-emerald-50 px-3 text-emerald-700
                  transition-all duration-200
                  hover:border-emerald-600 hover:bg-emerald-600
                  hover:text-white
                  disabled:cursor-not-allowed disabled:opacity-40
                "
              >
                <TbFileTypeXls size={19} />
                <span className="hidden text-xs font-semibold uppercase sm:inline">
                  Excel
                </span>
              </button>
            )}

            {showExportPDF && (
              <button
                type="button"
                disabled={isExportDisabled}
                onClick={onExportPDF}
                title="Download PDF"
                aria-label="Download PDF"
                className="
                  inline-flex h-9 items-center justify-center gap-2
                  rounded-md border border-rose-200
                  bg-rose-50 px-3 text-rose-700
                  transition-all duration-200
                  hover:border-rose-500 hover:bg-rose-500
                  hover:text-white
                  disabled:cursor-not-allowed disabled:opacity-40
                "
              >
                <FaFilePdf size={17} />
                <span className="hidden text-xs font-semibold uppercase sm:inline">
                  PDF
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TableFilters;
