import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useState } from "react";
import { AccessProvider } from "../../shared/context/AccessContext";
import { SocketProvider } from "../../shared/context/SocketContext";
import { useTheme } from "../../shared/context/ThemeContext";
import { useEffect } from "react";

export default function Adminmain() {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const { syncFromServer } = useTheme();
  useEffect(() => { syncFromServer(); }, [syncFromServer]); // pull saved appearance after login

  const toggleSidebar = () => {
    setSidebarOpen(!isSidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <AccessProvider>
    <SocketProvider>
      <Topbar toggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />
      <main className="app-bg min-h-screen">
        <div className={`w-full transition-all duration-300 pt-16 ${isSidebarOpen ? 'lg:pl-72' : 'lg:pl-20'}`}>
          <div className="p-4 space-y-4 sm:p-6 sm:space-y-6">
            <Outlet />
          </div>
        </div>
      </main>
    </SocketProvider>
    </AccessProvider>
  );
}