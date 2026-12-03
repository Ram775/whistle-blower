import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { LogOut, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { notify } from "../../utils/notify";
import LogoutModel from "../common/LogoutModel";

const CustomerHeader = () => {
  const navigate = useNavigate();

  const [isLogoutModelOpen, setIsLogoutModelOpen] = useState(false);

  const { user, customerLogout } = useAuth();

  const fullName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "User";

  const handleLogout = async () => {
    try {
      await customerLogout();

      setIsLogoutModelOpen(false);
      notify.success("Logged out successfully");
      navigate("/", { replace: true });
    } catch (error) {
      notify.error(
        error?.response?.data?.message || "Unable to logout. Please try again.",
      );
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex min-h-[76px] w-full items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Logo */}
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex shrink-0 cursor-pointer items-center"
            aria-label="Go to dashboard"
          >
            <img
              src="/images/logo.png"
              alt="GIC Re Logo"
              className="h-12 w-auto object-contain sm:h-14"
            />
          </button>

          {/* User Details and Logout */}
          <div className="flex items-center gap-3 sm:gap-6">
            {/* User Information */}
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1b2a5e]/10 text-[#1b2a5e]">
                <UserRound size={18} />
              </div>

              <div className="hidden min-w-0 sm:block">
               
                <p
                  className="max-w-[180px] truncate text-sm font-semibold text-[#1b2a5e]"
                  title={fullName}
                >
                  {fullName}
                </p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={() => setIsLogoutModelOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-md border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 transition-colors duration-200 hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-200 sm:px-4"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <LogoutModel
        isOpen={isLogoutModelOpen}
        onClose={() => setIsLogoutModelOpen(false)}
        onConfirm={handleLogout}
      />
    </>
  );
};

export default CustomerHeader;
