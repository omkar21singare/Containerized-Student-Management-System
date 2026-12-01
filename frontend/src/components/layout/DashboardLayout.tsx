import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { AnimatedBackground, BackgroundVariant } from '../common/AnimatedBackground';

export const DashboardLayout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();

  // Determine ambient background variant based on active route
  let variant: BackgroundVariant = 'default';
  if (location.pathname.startsWith('/student')) {
    variant = 'student';
  } else if (location.pathname.startsWith('/teacher')) {
    variant = 'teacher';
  } else if (location.pathname.startsWith('/admin')) {
    variant = 'admin';
  }

  const toggleMobileSidebar = () => {
    setMobileSidebarOpen((prev) => !prev);
  };

  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
  };

  return (
    <>
      <AnimatedBackground variant={variant} />
      <div className="app-container">
        {/* Mobile backdrop overlay */}
        <div
          className={`mobile-overlay ${mobileSidebarOpen ? 'active' : ''}`}
          onClick={closeMobileSidebar}
          aria-hidden="true"
        />

        <Sidebar isOpen={mobileSidebarOpen} onClose={closeMobileSidebar} />

        <div className="main-content">
          <Navbar
            onToggleMobileSidebar={toggleMobileSidebar}
            isMobileSidebarOpen={mobileSidebarOpen}
          />
          <main className="page-body">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};
