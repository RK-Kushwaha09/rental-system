import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { PropertySetupProvider } from './context/PropertySetupContext';

// Pages
import Login from './pages/Login';
import Signup from './pages/Signup';
import PropertySetup from './pages/PropertySetup';
import RoomsSetup from './pages/RoomsSetup';
import PricingSetup from './pages/PricingSetup';
import PropertyReview from './pages/PropertyReview';
import HomeDashboard from './pages/HomeDashboard';
import Rooms from './pages/Rooms';
import RoomDetail from './pages/RoomDetail';
import Tenants from './pages/Tenants';
import TenantProfile from './pages/TenantProfile';
import AddTenant from './pages/AddTenant';
import BillsDashboard from './pages/BillsDashboard';
import BillCreator from './pages/BillCreator';
import BillReceipt from './pages/BillReceipt';
import RecordPayment from './pages/RecordPayment';
import PaymentSuccess from './pages/PaymentSuccess';
import PropertySettings from './pages/PropertySettings';
import MobilePreview from './pages/MobilePreview';
import MaintenanceDashboard from './pages/MaintenanceDashboard';
import PropertySelect from './pages/PropertySelect';
import { AppIcon } from './components/AppIcons';
import { getApiBaseUrl } from './services/api';

/**
 * Global Error Boundary to prevent white screen crashes
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught rendering error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-viewport">
          <div
            className="app-shell"
            style={{
              maxWidth: '520px',
              minHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              textAlign: 'center',
              gap: '16px',
            }}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #FECACA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#DC2626',
              }}
            >
              <AppIcon name="outstanding" size={24} color="#DC2626" />
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '320px', lineHeight: '1.4' }}>
              {this.state.error?.message || 'An unexpected rendering error occurred. Please reload to try again.'}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              style={{
                backgroundColor: 'var(--color-interactive)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 24px',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Route guard that requires a valid JWT token in localStorage.
 * Redirects unauthenticated users to /login.
 */
function ProtectedRoute({ children }) {
  const token = localStorage.getItem('rm_auth_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

/**
 * Handles Android hardware / gesture back button events from Capacitor MainActivity.
 * If a modal or preview dialog is open, it closes the modal.
 * If on any nested screen, it navigates back in React Router history.
 */
function HardwareBackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleBackButton = (e) => {
      // 1. Close any open modal dialog or preview image if present
      const modalClose = document.querySelector('[data-modal-close="true"], .modal-close-btn, button[title="Close"], button[aria-label="Close"]');
      if (modalClose) {
        e.preventDefault();
        modalClose.click();
        return;
      }

      // 2. If not on a root dashboard/login page, navigate to previous screen
      const rootPaths = ['/', '/login', '/home', '/dashboard'];
      if (!rootPaths.includes(location.pathname)) {
        e.preventDefault();
        navigate(-1);
      }
    };

    window.addEventListener('appBackButton', handleBackButton);
    return () => window.removeEventListener('appBackButton', handleBackButton);
  }, [navigate, location]);

  return null;
}

function DesktopMobilePreviewToggle() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : false
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (typeof window === 'undefined') return null;
  const isInIframe = window.self !== window.top;
  const isCapacitor =
    window.location.protocol === 'capacitor:' ||
    Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  if (!isDesktop || isInIframe || isCapacitor || location.pathname === '/preview') {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => navigate(`/preview?path=${encodeURIComponent(location.pathname + location.search)}`)}
      title="Open Interactive Mobile Phone Frame"
      style={{
        position: 'fixed',
        right: '20px',
        bottom: '20px',
        zIndex: 1100,
        backgroundColor: '#172D52',
        color: '#FFFFFF',
        border: '1px solid #2A4370',
        borderRadius: '9999px',
        padding: '10px 16px',
        fontSize: '12.5px',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '7px',
        cursor: 'pointer',
        boxShadow: '0 10px 25px rgba(23, 45, 82, 0.28)',
      }}
    >
      <AppIcon name="smartphone" size={15} color="#63B3FF" />
      <span>Mobile Preview</span>
    </button>
  );
}

export default function App() {
  useEffect(() => {
    // Silent pre-warm ping on launch to wake up Render cloud backend immediately (eliminates cold start wait)
    try {
      const baseUrl = getApiBaseUrl();
      if (baseUrl && baseUrl.startsWith('http')) {
        fetch(`${baseUrl}/properties`, { method: 'GET' }).catch(() => {});
      }
    } catch (_) {}
  }, []);

  return (
    <PropertySetupProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <HardwareBackButtonHandler />
          <DesktopMobilePreviewToggle />
          <Routes>
          {/* Mobile Phone Frame Simulator (Laptop Preview) */}
          <Route path="/preview" element={<MobilePreview />} />

          {/* Default redirect to Login */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Public Authentication & Onboarding Flow */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/setup/property" element={<PropertySetup />} />
          <Route path="/setup/rooms" element={<RoomsSetup />} />
          <Route path="/setup/pricing" element={<PricingSetup />} />
          <Route path="/setup/review" element={<PropertyReview />} />

          {/* Protected property selector */}
          <Route path="/properties/select" element={<ProtectedRoute><PropertySelect /></ProtectedRoute>} />

          {/* Protected Home Dashboard */}
          <Route path="/home" element={<ProtectedRoute><HomeDashboard /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><HomeDashboard /></ProtectedRoute>} />

          {/* Protected Rooms Inventory & Detail */}
          <Route path="/rooms" element={<ProtectedRoute><Rooms /></ProtectedRoute>} />
          <Route path="/rooms/:roomId" element={<ProtectedRoute><RoomDetail /></ProtectedRoute>} />
          <Route path="/rooms/detail" element={<ProtectedRoute><RoomDetail /></ProtectedRoute>} />

          {/* Protected Tenant Flow */}
          <Route path="/tenants" element={<ProtectedRoute><Tenants /></ProtectedRoute>} />
          <Route path="/tenants/new" element={<ProtectedRoute><AddTenant /></ProtectedRoute>} />
          <Route path="/tenants/add" element={<ProtectedRoute><AddTenant /></ProtectedRoute>} />
          <Route path="/tenants/edit/:tenantId" element={<ProtectedRoute><AddTenant /></ProtectedRoute>} />
          <Route path="/tenants/edit" element={<ProtectedRoute><AddTenant /></ProtectedRoute>} />
          <Route path="/tenants/:tenantId" element={<ProtectedRoute><TenantProfile /></ProtectedRoute>} />

          {/* Protected Billing & Receipts Flow */}
          <Route path="/bills" element={<ProtectedRoute><BillsDashboard /></ProtectedRoute>} />
          <Route path="/bills/dashboard" element={<ProtectedRoute><BillsDashboard /></ProtectedRoute>} />
          <Route path="/bills/create" element={<ProtectedRoute><BillCreator /></ProtectedRoute>} />
          <Route path="/bills/creator" element={<ProtectedRoute><BillCreator /></ProtectedRoute>} />
          <Route path="/bills/receipt" element={<ProtectedRoute><BillReceipt /></ProtectedRoute>} />

          {/* Protected Payments Flow */}
          <Route path="/payments/record" element={<ProtectedRoute><RecordPayment /></ProtectedRoute>} />
          <Route path="/payments/success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />

          {/* Protected property maintenance and other expenses */}
          <Route path="/maintenance" element={<ProtectedRoute><MaintenanceDashboard /></ProtectedRoute>} />
          <Route path="/maintenance/expenses" element={<ProtectedRoute><MaintenanceDashboard /></ProtectedRoute>} />

          {/* Protected Property Settings & Management Controls (More Tab) */}
          <Route path="/more" element={<ProtectedRoute><PropertySettings /></ProtectedRoute>} />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </PropertySetupProvider>
);
}
