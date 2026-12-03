import React, { useState, useEffect } from "react";
import { getRoleFromToken } from "../../api/authHelper";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  User,
  Lock,
  LogOut,
} from "lucide-react";
import { Tooltip } from "antd";
import logo from "/images/logo.png";
import LogoutModel from "../common/LogoutModel";
import { useAuth } from "../../context/AuthContext";
import { notify } from "../../utils/notify";

const Sidebar = ({ collapsed, setCollapsed, NavData = [] }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const userRole = getRoleFromToken();
  const { user, logout } = useAuth();

  const [isLogoutModelOpen, setIsLogoutModelOpen] = useState(false);
  const [isFooterExpanded, setIsFooterExpanded] = useState(false);
  const [openMenus, setOpenMenus] = useState({});

  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.name ||
    user?.username ||
    "Admin User";

  const initial = fullName.charAt(0).toUpperCase();

  // Check active route recursively
  const isChildRouteActive = (menuItem, currentPath) => {
    if (menuItem.path && currentPath === menuItem.path) {
      return true;
    }

    if (menuItem.links?.some((link) => currentPath === link.path)) {
      return true;
    }

    if (
      menuItem.subMenus?.some((sub) => isChildRouteActive(sub, currentPath))
    ) {
      return true;
    }

    return false;
  };

  // Get deepest active menu name
  const getActiveMenuName = (menus, currentPath) => {
    let deepestMatch = null;
    let maxDepth = -1;

    const searchMenu = (items, depth = 0) => {
      items.forEach((item) => {
        if (item.path && currentPath === item.path && depth > maxDepth) {
          deepestMatch = item.name;
          maxDepth = depth;
        }

        if (item.links) {
          const activeLink = item.links.find(
            (link) => currentPath === link.path,
          );

          if (activeLink && depth + 1 > maxDepth) {
            deepestMatch = activeLink.label;
            maxDepth = depth + 1;
          }
        }

        if (item.subMenus) {
          searchMenu(item.subMenus, depth + 1);
        }
      });
    };

    searchMenu(menus);
    return deepestMatch;
  };

  // Automatically expand active route parents
  useEffect(() => {
    const newOpenMenus = {};

    const findAndExpandParents = (menus, parentKey = "") => {
      menus.forEach((menu) => {
        const menuKey = parentKey ? `${parentKey}-${menu.name}` : menu.name;

        if (menu.subMenus?.length) {
          if (isChildRouteActive(menu, location.pathname)) {
            newOpenMenus[menuKey] = true;
          }

          findAndExpandParents(menu.subMenus, menuKey);
        }
      });
    };

    findAndExpandParents(NavData);

    setOpenMenus((prev) => ({
      ...prev,
      ...newOpenMenus,
    }));
  }, [location.pathname, NavData]);

  // Update browser page title
  useEffect(() => {
    let activeMenuName = getActiveMenuName(NavData, location.pathname);

    if (!activeMenuName) {
      if (
        location.pathname.includes("edit-profile") ||
        location.pathname.includes("manage-profile") ||
        location.pathname.includes("profile")
      ) {
        activeMenuName = "My Profile";
      } else if (location.pathname.includes("change-password")) {
        activeMenuName = "Change Password";
      } else if (location.pathname.includes("dashboard")) {
        activeMenuName = "Dashboard";
      }
    }

    if (!activeMenuName) {
      const pathSegments = location.pathname.split("/").filter(Boolean);
      const lastSegment = pathSegments[pathSegments.length - 1];

      activeMenuName = lastSegment
        ? lastSegment
            .replace(/-/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase())
        : "GICRe Whistleblower";
    }

    document.title = `${activeMenuName} | GICRe Whistleblower`;
  }, [location.pathname, NavData]);

  // Toggle menu
  const toggleMenu = (menuKey, level = 1) => {
    if (collapsed) return;

    setOpenMenus((prev) => {
      if (level === 1) {
        return prev[menuKey] ? {} : { [menuKey]: true };
      }

      return {
        ...prev,
        [menuKey]: !prev[menuKey],
      };
    });
  };

  const isMenuOpen = (menuKey) => !!openMenus[menuKey];

  // Navigation link styling
  const getLinkClass = (isActive) => `
    flex w-full items-center gap-3 rounded-md px-4 py-3
    text-left text-sm transition-all duration-200
    ${collapsed ? "justify-center" : ""}
    ${
      isActive
        ? "border-l-4 border-blue-600 bg-blue-50 font-semibold text-blue-700"
        : "border-l-4 border-transparent text-gray-700 hover:bg-gray-50 hover:text-blue-700"
    }
  `;

  // Close sidebar on mobile
  const handleMobileClose = () => {
    if (window.innerWidth < 1024) {
      setCollapsed(true);
    }
  };

  // Logout
  const handleLogoutAction = async () => {
    try {
      await logout();

      setIsLogoutModelOpen(false);
      notify.success("Logged out successfully");
      navigate("/admin/login", { replace: true });
    } catch (error) {
      notify.error(
        error?.response?.data?.message || "Unable to logout. Please try again.",
      );
    }
  };

  // Recursive submenu renderer
  const renderSubMenus = (menus, parentKey = "", level = 2) => {
    return menus.map((sub) => {
      const menuKey = parentKey ? `${parentKey}-${sub.name}` : sub.name;

      const hasLinks = sub.links?.length > 0;
      const hasNestedMenus = sub.subMenus?.length > 0;
      const isOpen = isMenuOpen(menuKey);

      return (
        <div key={menuKey}>
          {hasLinks || hasNestedMenus ? (
            <button
              type="button"
              onClick={() => toggleMenu(menuKey, level)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-2 rounded-md px-4 py-2.5 text-left text-sm text-gray-600 transition-colors hover:bg-gray-50 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <span className="truncate">{sub.name}</span>

              <ChevronRight
                size={15}
                className={`shrink-0 transition-transform duration-200 ${
                  isOpen ? "rotate-90" : ""
                }`}
              />
            </button>
          ) : (
            <NavLink
              to={sub.path || "#"}
              end
              onClick={handleMobileClose}
              className={({ isActive }) =>
                `block rounded-md px-4 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "text-gray-600 hover:bg-gray-50 hover:text-blue-700"
                }`
              }
            >
              {sub.name}
            </NavLink>
          )}

          {(hasLinks || hasNestedMenus) && (
            <div
              className={`grid transition-all duration-300 ${
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="ml-4 space-y-1 border-l border-blue-100 py-1 pl-2">
                  {hasLinks &&
                    sub.links.map((link) => (
                      <NavLink
                        key={link.path}
                        to={link.path || "#"}
                        end
                        onClick={handleMobileClose}
                        className={({ isActive }) =>
                          `block rounded-md px-3 py-2 text-xs transition-colors ${
                            isActive
                              ? "bg-blue-50 font-semibold text-blue-700"
                              : "text-gray-500 hover:bg-gray-50 hover:text-blue-700"
                          }`
                        }
                      >
                        {link.label}
                      </NavLink>
                    ))}

                  {hasNestedMenus &&
                    renderSubMenus(sub.subMenus, menuKey, level + 1)}
                </div>
              </div>
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <>
      {/* Mobile Overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden"
          onClick={() => setCollapsed(true)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 z-50 flex h-screen flex-col
          overflow-hidden border-r border-gray-200 bg-white
          transition-all duration-300 ease-in-out
          lg:sticky lg:top-0
          ${
            collapsed
              ? "w-0 -translate-x-full border-r-0 lg:w-20 lg:translate-x-0 lg:border-r"
              : "w-64 translate-x-0"
          }
        `}
      >
        {/* Header */}
        <div className="relative flex h-20 shrink-0 items-center border-b border-gray-200 px-4">
          {!collapsed && (
            <div className="flex flex-1 items-center">
              <img
                src={logo}
                alt="GIC Re Logo"
                className="h-12 w-40 object-contain object-left"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            className={`
              flex h-9 w-9 items-center justify-center rounded-md
              bg-[#162f6a] text-white transition-colors
              hover:bg-[#214aab] focus:outline-none focus:ring-2
              focus:ring-blue-200
              ${collapsed ? "mx-auto" : "absolute right-4"}
            `}
          >
            {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="custom-scrollbar flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-2 py-4">
          {NavData.map((menu) => {
            const Icon = menu.icon;
            const hasSubMenus = menu.subMenus?.length > 0;
            const isOpen = isMenuOpen(menu.name);

            if (!hasSubMenus) {
              return (
                <NavLink
                  key={menu.name}
                  to={menu.path || "#"}
                  end
                  title={collapsed ? menu.name : ""}
                  className={({ isActive }) => getLinkClass(isActive)}
                  onClick={() => {
                    setOpenMenus({});
                    handleMobileClose();
                  }}
                >
                  {Icon && <Icon size={20} className="shrink-0" />}

                  {!collapsed && (
                    <span className="truncate font-medium">{menu.name}</span>
                  )}
                </NavLink>
              );
            }

            return (
              <div key={menu.name}>
                <button
                  type="button"
                  onClick={() => toggleMenu(menu.name, 1)}
                  aria-expanded={isOpen}
                  title={collapsed ? menu.name : ""}
                  className={getLinkClass(
                    isOpen || isChildRouteActive(menu, location.pathname),
                  )}
                >
                  {Icon && <Icon size={20} className="shrink-0" />}

                  {!collapsed && (
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                      <span className="truncate font-semibold">
                        {menu.name}
                      </span>

                      <ChevronDown
                        size={16}
                        className={`shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  )}
                </button>

                {/* Nested Navigation */}
                {!collapsed && (
                  <div
                    className={`grid transition-all duration-300 ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="ml-6 mt-1 space-y-1 border-l border-gray-300 pl-2">
                        {renderSubMenus(menu.subMenus, menu.name, 2)}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer User Menu */}
        <div className="shrink-0 border-t border-[#263f79] bg-[#162f6a] text-blue-100">
          {/* Footer Options */}
          <div
            className={`grid transition-all duration-300 ${
              !collapsed && isFooterExpanded
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="space-y-1 bg-[#162f6a] p-2">
                <button
                  type="button"
                  onClick={() => {
                    navigate("/admin/profile");
                    handleMobileClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/20"
                >
                  <User size={17} />
                  <span>My Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigate(
                      userRole === "User"
                        ? "/user/change-password"
                        : "/admin/change-password",
                    );
                    handleMobileClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/20"
                >
                  <Lock size={17} />
                  <span>Change Password</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsLogoutModelOpen(true)}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-red-200 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/20"
                >
                  <LogOut size={17} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>

          {/* User Profile Toggle */}
          <button
            type="button"
            onClick={() => !collapsed && setIsFooterExpanded(!isFooterExpanded)}
            disabled={collapsed}
            aria-expanded={isFooterExpanded}
            aria-label="User Menu"
            className={`
              flex w-full items-center gap-3 px-4 py-3
              transition-colors hover:bg-white/10
              focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white/20
              ${collapsed ? "justify-center" : "justify-between"}
            `}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#162f6a] shadow-sm">
                {initial}
              </div>

              {!collapsed && (
                <Tooltip title={fullName} placement="top">
                  <span className="max-w-[135px] truncate text-sm font-semibold">
                    {fullName}
                  </span>
                </Tooltip>
              )}
            </div>

            {!collapsed && (
              <ChevronUp
                size={18}
                className={`shrink-0 transition-transform duration-300 ${
                  isFooterExpanded ? "rotate-180" : ""
                }`}
              />
            )}
          </button>
        </div>
      </aside>

      {/* Logout Confirmation */}
      <LogoutModel
        isOpen={isLogoutModelOpen}
        onClose={() => setIsLogoutModelOpen(false)}
        onConfirm={handleLogoutAction}
      />
    </>
  );
};

export default Sidebar;
