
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
        error?.response?.data?.message || "Unable to logout. Please try again."
      );
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white shadow-sm">
        <nav
          aria-label="Customer navigation"
          className="mx-auto flex min-h-[68px] w-full max-w-[1920px] items-center justify-between gap-2 px-3 py-3 sm:min-h-[76px] sm:gap-4 sm:px-6 lg:px-8"
        >
          {/* Logo */}
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="inline-flex min-w-0 shrink items-center rounded-md "
            aria-label="Go to customer dashboard"
          >
            <img
              src="/images/logo.png"
              alt="GIC Re"
              className="h-9 w-auto max-w-[125px] object-contain sm:h-12 sm:max-w-[180px] lg:h-14"
            />
          </button>

          {/* User Details and Logout */}
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-4 lg:gap-6">
            {/* User Information */}
            <div
              className="flex min-w-0 max-w-[150px] items-center gap-2 sm:max-w-[220px] sm:gap-2.5 lg:max-w-[260px]"
              aria-label={`Logged in as ${fullName}`}
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1b2a5e]/10 text-[#1b2a5e] sm:h-10 sm:w-10"
                aria-hidden="true"
              >
                <UserRound size={18} focusable="false" />
              </div>

              <div className="min-w-0">
                <p
                  className="truncate text-xs font-semibold text-[#1b2a5e] sm:text-sm"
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
              aria-label="Logout from your account"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md border border-red-200 bg-white px-2.5 py-2 text-xs font-semibold text-red-700 transition-colors duration-200 hover:border-red-300 hover:bg-red-50 hover:text-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 active:bg-red-100 sm:min-h-11 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <LogOut
                size={16}
                aria-hidden="true"
                focusable="false"
              />
              <span>Logout</span>
            </button>
          </div>
        </nav>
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
