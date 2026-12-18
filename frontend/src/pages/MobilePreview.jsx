import React, { useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  RotateCw,
  ArrowLeft,
  Maximize2,
  Home,
  DoorClosed,
  Users,
  Receipt,
  Wrench,
  LayoutGrid,
  LogIn,
  Wifi,
  BatteryFull,
} from 'lucide-react';
import VasatiqLogo from '../components/VasatiqLogo';

const DEVICES = [
  { id: 'small', label: 'Small Android', sub: '360 × 760', width: 360, height: 760 },
  { id: 'standard', label: 'Standard Mobile', sub: '390 × 844', width: 390, height: 844 },
  { id: 'large', label: 'Large Android', sub: '412 × 915', width: 412, height: 915 },
];

const QUICK_ROUTES = [
  { label: 'Home', path: '/home', icon: Home },
  { label: 'Rooms', path: '/rooms', icon: DoorClosed },
  { label: 'Tenants', path: '/tenants', icon: Users },
  { label: 'Bills', path: '/bills', icon: Receipt },
  { label: 'Maintenance', path: '/maintenance', icon: Wrench },
  { label: 'More', path: '/more', icon: LayoutGrid },
  { label: 'Login', path: '/login', icon: LogIn },
];

/**
 * Interactive Mobile Device Frame Simulator for Laptop/Desktop Preview.
 * Renders the live app inside a true mobile-width iframe so responsive breakpoints,
 * sticky headers, scroll-aware BottomNav, and touch layout behave identically to a phone.
 */
export default function MobilePreview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPath = searchParams.get('path') || '/home';

  const [device, setDevice] = useState(DEVICES[1]);
  const [currentRoute, setCurrentRoute] = useState(initialPath);
  const [reloadNonce, setReloadNonce] = useState(0);
  const iframeRef = useRef(null);

  const handleRouteJump = (path) => {
    setCurrentRoute(path);
    setReloadNonce((n) => n + 1);
  };

  const handleBackInFrame = () => {
    try {
      iframeRef.current?.contentWindow?.history?.back();
    } catch {
      // Ignore cross-frame restriction if any
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0F172A',
        color: '#F8FAFC',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '32px',
        padding: '24px',
        fontFamily: 'var(--font-body)',
      }}
    >
      {/* Left Control Panel */}
      <aside
        style={{
          width: '290px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
          borderRadius: '20px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <VasatiqLogo size={38} variant="dark" rounded="10px" />
          <div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#FFFFFF' }}>
              Vasatiq Preview
            </div>
            <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
              Property Management Platform
            </div>
          </div>
        </div>

        {/* Device Size Presets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.05em' }}>
            PHONE SCREEN SIZE
          </span>
          {DEVICES.map((d) => {
            const active = device.id === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDevice(d)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: active ? '1px solid #3B82F6' : '1px solid #334155',
                  backgroundColor: active ? 'rgba(29, 78, 216, 0.22)' : '#0F172A',
                  color: active ? '#FFFFFF' : '#CBD5E1',
                  cursor: 'pointer',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                <span>{d.label}</span>
                <span style={{ fontSize: '11px', color: active ? '#93C5FD' : '#64748B' }}>{d.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Screen Jump */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.05em' }}>
            JUMP TO SCREEN
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {QUICK_ROUTES.map((item) => {
              const IconComp = item.icon;
              const active = currentRoute === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleRouteJump(item.path)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 10px',
                    borderRadius: '9px',
                    border: active ? '1px solid #3B82F6' : '1px solid #334155',
                    backgroundColor: active ? '#1D4ED8' : '#0F172A',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <IconComp size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Frame Actions */}
        <div style={{ display: 'flex', gap: '8px', paddingTop: '4px', borderTop: '1px solid #334155' }}>
          <button
            type="button"
            onClick={handleBackInFrame}
            style={{
              flex: 1,
              height: '36px',
              borderRadius: '9px',
              border: '1px solid #334155',
              backgroundColor: '#0F172A',
              color: '#E2E8F0',
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            style={{
              flex: 1,
              height: '36px',
              borderRadius: '9px',
              border: '1px solid #334155',
              backgroundColor: '#0F172A',
              color: '#E2E8F0',
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <RotateCw size={14} />
            <span>Reload</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate(currentRoute)}
          style={{
            width: '100%',
            height: '38px',
            borderRadius: '10px',
            border: '1px solid #475569',
            backgroundColor: 'transparent',
            color: '#CBD5E1',
            fontSize: '12px',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            cursor: 'pointer',
          }}
        >
          <Maximize2 size={14} />
          <span>Exit to Normal View</span>
        </button>
      </aside>

      {/* Center Realistic Mobile Phone Bezel */}
      <div
        style={{
          padding: '12px',
          borderRadius: '44px',
          backgroundColor: '#020617',
          border: '3px solid #334155',
          boxShadow: '0 30px 70px rgba(0, 0, 0, 0.65), inset 0 0 0 2px #1E293B',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Phone Screen Container */}
        <div
          style={{
            width: `${device.width}px`,
            height: `${Math.min(device.height, 844)}px`,
            maxHeight: '86vh',
            borderRadius: '32px',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
          }}
        >
          {/* Realistic Android / Mobile Status Bar */}
          <div
            style={{
              height: '28px',
              padding: '0 18px',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              fontWeight: 700,
              flexShrink: 0,
              position: 'relative',
              borderBottom: '1px solid #F1F5F9',
            }}
          >
            <span>9:41</span>
            {/* Camera punch-hole */}
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: '#0F172A',
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800 }}>5G</span>
              <Wifi size={12} />
              <BatteryFull size={14} />
            </div>
          </div>

          {/* Live App Iframe */}
          <iframe
            key={`${currentRoute}_${reloadNonce}`}
            ref={iframeRef}
            src={currentRoute}
            title="Vasatiq Mobile View"
            style={{
              width: '100%',
              flex: 1,
              border: 'none',
              backgroundColor: '#F8FAFC',
            }}
          />

          {/* Bottom Gesture Pill */}
          <div
            style={{
              height: '16px',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: '105px',
                height: '4px',
                borderRadius: '9999px',
                backgroundColor: '#CBD5E1',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
