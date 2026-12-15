
import { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from "./components/Sidebar";
import UnlockFarm from "./components/UnlockFarm";
import Login from "./components/Login";
import AdminOperationalPortal from "./components/AdminOperationalPortal";
import MonthlyAcreages from "./components/MonthlyAcreages";
import FarmManagement from "./components/FarmManagement";
import AssignAcreage from "./components/AssignAcreage";
import ClientAccounts from "./components/ClientAccounts";
import TeamManagers from "./components/TeamManagers";
import AllocateAcreage from "./components/AllocateAcreage";
import Registration from "./components/Register";
import ClientMonthlyReport from "./components/ClientMonthlyReport";
import ManagerMonthlyReport from "./components/ManagerMonthlyReport";
import LeadPipeline from "./components/LeadPipeline";
import Opportunities from "./components/Opportunities";
import GreenTeam from "./components/GreenTeam";
import AccessControl from "./components/AccessControl";
import SuperAdminDashboard from "./components/SuperAdminDashboard";
import MarketingDashboard from "./components/MarketingDashboard";
import OperationDashboard from "./components/OperationDashboard";
import SalesDashboard from "./components/SalesDashboard";
import AgricultureDashboard from "./components/AgricultureDashboard";
import AllSalesData from "./components/AllSalesData";
import Pricing from "./components/Pricing";
import ProspectStatsCards from "./components/ProspectStatsCards";
import TaskCalendar from "./components/TaskCalendar";
import InvoiceInfo from "./components/InvoiceInfo";
import PaymentApproval from "./components/PaymentApproval";
import UserSearch from "./components/UserSearch";
import { useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { Toaster } from 'react-hot-toast';
import EarlyAccessBanner from './components/EarlyAccessBanner';

import EarlyAccessBannerCustom from './components/EarlyAccessBannerCustom';
import * as XLSX from 'xlsx';

function App() {
  const { user, loading, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState(() => {
    return localStorage.getItem('currentPage') || 'operation-dashboard';
  });
  const [hasRedirected, setHasRedirected] = useState(false);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 1024 : false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  

const [excelNumbers, setExcelNumbers] = useState([]);

const normalizePhoneNumber = (value) => {
  return String(value ?? '').replace(/\D/g, '');
};

useEffect(() => {
  let cancelled = false;

  const loadPhoneNumbers = async () => {
    const filePaths = [
      '/pending_payments_numbers.xlsx',
      '/pending_payments_numbers.xls',
      '/pending_payments_numbers.csv',
    ];

    for (const path of filePaths) {
      try {
        const response = await fetch(path, {
          cache: 'no-store',
        });

        if (!response.ok) continue;

        // Missing files may return the app's HTML page.
        const contentType =
          response.headers.get('content-type') || '';

        if (contentType.includes('text/html')) continue;

        const buffer = await response.arrayBuffer();
        const workbook = XLSX.read(buffer, {
          type: 'array',
          raw: true,
        });

        if (!workbook.SheetNames.length) continue;

        const sheet =
          workbook.Sheets[workbook.SheetNames[0]];

        const rows = XLSX.utils.sheet_to_json(sheet, {
          defval: '',
          raw: false,
        });

        const numbers = rows
        .map(row => normalizePhoneNumber(row.phone_number))
        .filter(number => number.length > 0);

        if (!cancelled) {
          setExcelNumbers([...new Set(numbers)]);
        }

        return;
      } catch (error) {
        console.warn(`Could not read ${path}:`, error);
      }
    }

    if (!cancelled) {
      setExcelNumbers([]);
      console.error('No valid Pending Payments Excel/CSV file found.');
    }
  };

  loadPhoneNumbers();

  return () => {
    cancelled = true;
  };
}, []);


  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auto-refresh the website after every 24 hours
  useEffect(() => {
    const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
    const lastRefreshKey = 'app_last_refresh_time';

    const checkAndScheduleRefresh = () => {
      const now = Date.now();
      const lastRefresh = Number(localStorage.getItem(lastRefreshKey)) || now;

      if (!localStorage.getItem(lastRefreshKey)) {
        localStorage.setItem(lastRefreshKey, String(now));
      }

      const elapsed = now - lastRefresh;
      const remainingTime = Math.max(0, REFRESH_INTERVAL_MS - elapsed);

      if (elapsed >= REFRESH_INTERVAL_MS) {
        localStorage.setItem(lastRefreshKey, String(now));
        window.location.reload();
        return null;
      }

      return setTimeout(() => {
        localStorage.setItem(lastRefreshKey, String(Date.now()));
        window.location.reload();
      }, remainingTime);
    };

    let timer = checkAndScheduleRefresh();

    // Check on visibility change (e.g. laptop wakes up from sleep or tab returns to focus)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        const lastRefresh = Number(localStorage.getItem(lastRefreshKey)) || now;
        if (now - lastRefresh >= REFRESH_INTERVAL_MS) {
          localStorage.setItem(lastRefreshKey, String(now));
          window.location.reload();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const [selectedManagerMobile, setSelectedManagerMobile] = useState(null);
  const handlePageChange = (page,mobileNo = null) => {
    setCurrentPage(page);
    localStorage.setItem('currentPage', page);

    setIsSidebarOpen(false); // Close sidebar on mobile navigation
    if (mobileNo) {
    setSelectedManagerMobile(mobileNo);
  }
  };

  const handleLogout = () => {
    localStorage.removeItem('currentPage');
    setHasRedirected(false);
    setCurrentPage('monthly-acreages');
    setIsSidebarOpen(false); // Close sidebar on logout
    logout();
  };

  // Reset redirect status when logged in user changes
  const userIdentity = user ? (user.phone_number || user.phoneNumber || user.username || user.name || JSON.stringify(user)) : null;
  useEffect(() => {
    setHasRedirected(false);
  }, [userIdentity]);

  // Single unified effect for role-based redirect and page restore
  useEffect(() => {
    if (!user) {
      setHasRedirected(false);
      return;
    }

    if (hasRedirected) return;

    const savedPage = localStorage.getItem('currentPage');
    let role = (user.role || user.user_role || user.type || 'user').toLowerCase().trim();

    // Allowed pages per role
    const allowedPartnerPages = ['super-admin-dashboard', 'unlock-farm', 'register'];
    const allowedManagerPages = ['unlock-farm', 'register', 'manager-monthly-report'];
    const allowedClientPages = ['client-monthly-report', 'unlock-farm', 'register'];
    const allowedTechPages = ['green-team'];
    const allowedAccountsPages = ['invoice-info', 'payment-approval'];
    const allowedOperationsPages = ['operation-dashboard', 'monthly-acreages', 'unlock-farm', 'register', 'assign-acreages', 'lead-pipeline', 'opportunities', 'all-sales-data', 'pricing', 'green-team', 'prospect-stats', 'task-calendar', 'invoice-info', 'user-search', 'payment-approval'];
    const allowedSalesPages = ['sales-dashboard', 'sales-acreage', 'sales-clients', 'assign-acreages', 'lead-pipeline', 'unlock-farm', 'opportunities', 'pricing', 'task-calendar'];
    const allowedMarketingPages = ['marketing-dashboard'];
    const allowedAgriculturePages = ['agriculture-dashboard'];

    // After refresh — restore saved page (but check if it's appropriate for user role)
    if (savedPage) {
      if (role === 'partner' && !allowedPartnerPages.includes(savedPage)) {
        setCurrentPage('super-admin-dashboard');
        localStorage.setItem('currentPage', 'super-admin-dashboard');
      } else if (role.includes('tech') && !allowedTechPages.includes(savedPage)) {
        setCurrentPage('green-team');
        localStorage.setItem('currentPage', 'green-team');
      } else if (role === 'manager' && !allowedManagerPages.includes(savedPage)) {
        setCurrentPage('unlock-farm');
        localStorage.setItem('currentPage', 'unlock-farm');
      } else if (role === 'client' && !allowedClientPages.includes(savedPage)) {
        setCurrentPage('client-monthly-report');
        localStorage.setItem('currentPage', 'client-monthly-report');
      } else if (role === 'accounts' && !allowedAccountsPages.includes(savedPage)) {
        setCurrentPage('payment-approval');
        localStorage.setItem('currentPage', 'payment-approval');
      } else if ((role === 'operation' || role === 'operations' || role === 'ops') && !allowedOperationsPages.includes(savedPage)) {
        setCurrentPage('operation-dashboard');
        localStorage.setItem('currentPage', 'operation-dashboard');
      } else if (role === 'sales' && !allowedSalesPages.includes(savedPage)) {
        setCurrentPage('sales-dashboard');
        localStorage.setItem('currentPage', 'sales-dashboard');
      } else if (role === 'marketing' && !allowedMarketingPages.includes(savedPage)) {
        setCurrentPage('marketing-dashboard');
        localStorage.setItem('currentPage', 'marketing-dashboard');
      } else if (role === 'agriculture' && !allowedAgriculturePages.includes(savedPage)) {
        setCurrentPage('agriculture-dashboard');
        localStorage.setItem('currentPage', 'agriculture-dashboard');
      } else {
        // Normal page restore
        setCurrentPage(savedPage);
      }
      setHasRedirected(true);
      return;
    }

    // Fresh login — redirect based on role
    if (role === 'partner') {
      setCurrentPage('super-admin-dashboard');
      localStorage.setItem('currentPage', 'super-admin-dashboard');
    } else if (role === 'marketing') {
      setCurrentPage('marketing-dashboard');
      localStorage.setItem('currentPage', 'marketing-dashboard');
    } else if (role === 'agriculture') {
      setCurrentPage('agriculture-dashboard');
      localStorage.setItem('currentPage', 'agriculture-dashboard');
    } else if (role === 'sales') {
      setCurrentPage('sales-dashboard');
      localStorage.setItem('currentPage', 'sales-dashboard');
    } else if (role === 'client') {
      setCurrentPage('client-monthly-report');
      localStorage.setItem('currentPage', 'client-monthly-report');
    } else if (role === 'accounts') {
      setCurrentPage('payment-approval');
      localStorage.setItem('currentPage', 'payment-approval');
    } else if (role.includes('tech')) {
      setCurrentPage('green-team');
      localStorage.setItem('currentPage', 'green-team');
    } else if (role === 'manager' || role === 'test' || role === 'user') {
      setCurrentPage('unlock-farm');
      localStorage.setItem('currentPage', 'unlock-farm');
    } else {
      // operation, admin, default
      setCurrentPage('operation-dashboard');
      localStorage.setItem('currentPage', 'operation-dashboard');
    }

    setHasRedirected(true);
  }, [user, hasRedirected]);

  // Build user display object from auth context data
  const getUserDisplay = () => {
    if (!user) return null;
    const username = user.name || user.full_name || user.first_name || user.last_name || user.phone_number || user.username || 'User';
    const firstName = user.first_name || '';
    const lastName = user.last_name || '';
    const fullNameFromAPI = user.full_name || user.name || '';
    let formattedName = fullNameFromAPI;
    if (!formattedName && (firstName || lastName)) {
      formattedName = `${firstName} ${lastName}`.trim();
    }
    if (!formattedName) {
      formattedName = username;
    }
    return {
      name: formattedName,
      username: username,
      fullName: formattedName,
      role: user.role || user.user_role || user.type || 'User',
      phone_number: normalizePhoneNumber(
      user.phone_number || user.phoneNumber || user.pNumber
    ),
      admin_api_key: user.admin_api_key || null
    };
  };

  const userDisplay = getUserDisplay();


  const shouldShowBanner = () => {
    if (!userDisplay) return false;
    const role = (userDisplay.role || '').toLowerCase().trim();

    if (role === 'operation' || role === 'operations') {
      return currentPage === 'monthly-acreages' || currentPage === 'sat2farm-admin-portal';
    }

    if (role === 'sales') {
      return currentPage === 'assign-acreages';
    }

    if (role === 'manager') {
      return currentPage === 'unlock-farm';
    }

    if (role === 'tech department' || role === 'tech-department' || role === 'tech') {
      return false; // Tech Department users don't see banners
    }

    return true;
  };

  const renderCurrentPage = () => {
    const getComponent = () => {
      switch (currentPage) {
        case 'operation-dashboard':
          return <OperationDashboard user={userDisplay} onPageChange={handlePageChange} />;
        case 'unlock-farm':
          return <UnlockFarm user={userDisplay} onPageChange={handlePageChange} />;
        case 'monthly-acreages':
          return <MonthlyAcreages user={userDisplay} onPageChange={handlePageChange} />;
        case 'farm-management':
          return <FarmManagement user={userDisplay} onPageChange={handlePageChange} />;
        case 'assign-acreages':
          return <AssignAcreage user={userDisplay} onPageChange={handlePageChange} />;
        case 'sales-clients':
          return <ClientAccounts user={userDisplay} onPageChange={handlePageChange} />;
        case 'client-team':
          return <TeamManagers user={userDisplay} onPageChange={handlePageChange} />;
        case 'client-alloc':
          return <AllocateAcreage user={userDisplay} onPageChange={handlePageChange} />;
        case 'admin-operational-portal':
          return <AdminOperationalPortal user={userDisplay} onPageChange={handlePageChange} />;
        case 'sat2farm-admin-portal':
          return <MonthlyAcreages user={userDisplay} onPageChange={handlePageChange} />;
        case 'register':
          return <Registration user={userDisplay} onPageChange={handlePageChange} />;
        case 'client-monthly-report':
          return <ClientMonthlyReport user={userDisplay} onPageChange={handlePageChange} />;
        case 'manager-monthly-report':
          return <ManagerMonthlyReport
      user={userDisplay}
      onPageChange={handlePageChange}
      selectedMobile={selectedManagerMobile} />;
        case 'lead-pipeline':
          return <LeadPipeline user={userDisplay} onPageChange={handlePageChange} />;
        case 'opportunities':
          return <Opportunities user={userDisplay} onPageChange={handlePageChange} />;
        case 'green-team':
          return <GreenTeam user={userDisplay} onPageChange={handlePageChange} />;
        case 'super-admin-dashboard':
          return <SuperAdminDashboard user={userDisplay} onPageChange={handlePageChange} />;
        case 'marketing-dashboard':
          return <MarketingDashboard user={userDisplay} onPageChange={handlePageChange} />;
        case 'sales-dashboard':
          return <SalesDashboard user={userDisplay} onPageChange={handlePageChange} />;
        case 'agriculture-dashboard':
          return <AgricultureDashboard user={userDisplay} onPageChange={handlePageChange} />;
        case 'all-sales-data':
          return <AllSalesData user={userDisplay} onPageChange={handlePageChange} />;
        case 'pricing':
          return <Pricing user={userDisplay} onPageChange={handlePageChange} />;
        case 'prospect-stats':
          return <ProspectStatsCards user={userDisplay} />;
        case 'task-calendar':
          return <TaskCalendar user={userDisplay} onPageChange={handlePageChange} />;
        case 'invoice-info':
          return <InvoiceInfo user={userDisplay} onPageChange={handlePageChange} />;
        case 'payment-approval':
          return <PaymentApproval user={userDisplay} />;
        case 'user-search':
          return <UserSearch user={userDisplay} />;
        default:
          return <OperationDashboard user={userDisplay} onPageChange={handlePageChange} />;
      }
    };

    const component = getComponent();

    return (
      <AccessControl user={userDisplay} currentPage={currentPage} onPageChange={handlePageChange}>
        {component}
      </AccessControl>
    );
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
        color: '#94a3b8',
        fontSize: '1.125rem',
      }}>
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <LanguageProvider role={user?.role || user?.user_role || user?.type || ''}>
      <div style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
        position: 'relative'
      }}>
      {/* Sidebar Backdrop Overlay on Mobile */}
      {isMobile && isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(2px)',
            zIndex: 99998,
            transition: 'opacity 0.3s ease'
          }}
        />
      )}

      {/* Hamburger Button on Mobile */}
      {isMobile && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          style={{
            position: 'absolute',
            top: shouldShowBanner() ? '50px' : '10px',
            left: '10px',
            zIndex: 99997,
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e0d8',
            borderRadius: '6px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            cursor: 'pointer'
          }}
          aria-label="Open menu"
        >
          <Menu size={18} style={{ color: '#5F5E5A' }} />
        </button>
      )}

      {/* Sidebar Container */}
      <div style={
        isMobile ? {
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          width: '256px',
          zIndex: 99999,
          borderRight: '1px solid #334155',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
          transform: isSidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        } : {
          width: '256px',
          flexShrink: 0,
          borderRight: '1px solid #334155',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
        }
      }>
        <Sidebar 
          onLogout={handleLogout} 
          user={userDisplay} 
          onPageChange={handlePageChange} 
          currentPage={currentPage}
          onClose={() => setIsSidebarOpen(false)}
          isMobile={isMobile}
        />
      </div>
      <div style={{
        flex: 1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
          
{shouldShowBanner() && (
  excelNumbers.includes(
    normalizePhoneNumber(userDisplay?.phone_number)
  ) ? (
    <EarlyAccessBannerCustom user={userDisplay} />
  ) : (
    <EarlyAccessBanner user={userDisplay} />
  )
)}

        <div style={{
          flex: 1,
          overflow: 'hidden'
        }}>
          {renderCurrentPage()}
        </div>
      </div>
      <Toaster
        position="top-center"
        containerStyle={{ zIndex: 99999, top: 24 }}
        toastOptions={{
          duration: 5000,
          style: {
            borderRadius: '10px',
            padding: '14px 18px',
            fontSize: '14px',
            fontWeight: '500',
            maxWidth: '650px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            wordBreak: 'break-word',
          },
          success: {
            style: {
              background: '#f0fdf4',
              color: '#166534',
              border: '1px solid #86efac',
            },
            iconTheme: {
              primary: '#22c55e',
              secondary: '#ffffff',
            },
          },
          error: {
            duration: 6000,
            style: {
              background: '#fef2f2',
              color: '#991b1b',
              border: '1px solid #fca5a5',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#ffffff',
            },
          },
          loading: {
            style: {
              background: '#f8fafc',
              color: '#1e293b',
              border: '1px solid #cbd5e1',
            },
          },
        }}
      />
    </div>
    </LanguageProvider>
  );
}

export default App;
