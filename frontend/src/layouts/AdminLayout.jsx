import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import AdminSidebar from "../components/sidebar/AdminSidebar";
import { Footer } from "antd/es/layout/layout";

const AdminLayout = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  const [collapsed, setCollapsed] = useState(window.innerWidth < 1024);

  const location = useLocation();

  // Close sidebar on mobile after route change
  useEffect(() => {
    if (isMobile) {
      setCollapsed(true);
    }
  }, [location.pathname]);

  // Responsive screen handling
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;

      setIsMobile(mobile);
      setCollapsed(mobile);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="h-screen flex bg-gray-50 overflow-hidden relative">
      {/* MOBILE HEADER */}
      {isMobile && (
        <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 shadow-sm z-30 flex items-center px-4">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-100 transition"
            aria-label="Open sidebar"
          >
            <Menu size={24} />
          </button>
        </header>
      )}

      {/* SIDEBAR */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50 h-full
          transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0 lg:z-auto

          ${
            isMobile
              ? collapsed
                ? "-translate-x-full"
                : "translate-x-0"
              : "translate-x-0"
          }
        `}
      >
        <AdminSidebar
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          isMobile={isMobile}
        />
      </div>

      {/* MOBILE OVERLAY */}
      {isMobile && !collapsed && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setCollapsed(true)}
        />
      )}

      {/* MAIN CONTENT */}
      <div
        className={`
          flex flex-col flex-1 min-w-0 h-full overflow-hidden
          ${isMobile ? "pt-16" : ""}
        `}
      >
        <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto">
          <div className="max-w-full mx-auto w-full">
            <Outlet />
          </div>
        </main>

        <Footer className="!shrink-0 !m-0" />
      </div>
    </div>
  );
};

export default AdminLayout;
