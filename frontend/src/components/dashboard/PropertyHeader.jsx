import React, { useState, useRef, useEffect } from 'react';
import VasatiqLogo from '../VasatiqLogo';
import { AppIcon, IconTile } from '../AppIcons';

/**
 * Section A — Preserved App Header + Compact Context Strip
 * Maintains Vasatiq branding, current property name, property switcher,
 * notification icon with live alerts, and owner profile avatar.
 */
export default function PropertyHeader({
  propertyName,
  propertyAddress,
  billingMonth,
  ownerName,
  ownerInitial,
  actionItems = [],
  showContextStrip = true,
  onSwitchProperty,
  onOpenSettings,
  onNavigate,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const notifRef = useRef(null);
  const switcherRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(e.target)) {
        setSwitcherOpen(false);
      }
    };
    if (notifOpen || switcherOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen, switcherOpen]);

  const urgentCount = actionItems.length;

  return (
    <>
      <header
        style={{
          height: '64px',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid var(--color-border)',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        {/* Left: Brand Mark + Title + Property Switcher Dropdown */}
        <div ref={switcherRef} style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1, position: 'relative' }}>
          <VasatiqLogo size={36} variant="dark" rounded="10px" />

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '16px',
                fontWeight: 800,
                color: '#172D52',
                letterSpacing: '-0.02em',
                lineHeight: '1.15',
              }}
            >
              Vasatiq
            </div>

            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              aria-label="Switch or manage property"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: 800,
                color: 'var(--color-interactive)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                marginTop: '1px',
                maxWidth: '100%',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {propertyName || 'My Property'}
              </span>
              <AppIcon name="chevronDown" size={14} strokeWidth={2.2} style={{ flexShrink: 0 }} />
            </button>
          </div>

          {/* Property Switcher Menu */}
          {switcherOpen && (
            <div
              style={{
                position: 'absolute',
                top: '50px',
                left: 0,
                width: '250px',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: '14px',
                boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '10px 14px', backgroundColor: '#F8FAFC', borderBottom: '1px solid var(--color-border-subtle)' }}>
                <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#64748B', letterSpacing: '0.04em' }}>
                  ACTIVE PROPERTY
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--color-text-main)', marginTop: '2px' }}>
                  {propertyName || 'My Property'}
                </div>
                {propertyAddress && (
                  <div style={{ fontSize: '11px', color: '#64748B', marginTop: '1px' }}>
                    {propertyAddress}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen(false);
                  onSwitchProperty();
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: 'none',
                  borderBottom: '1px solid var(--color-border-subtle)',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--color-interactive)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <AppIcon name="switchProperty" size={16} />
                <span>Switch / Setup Property</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen(false);
                  onOpenSettings();
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: 'none',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--color-text-main)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <AppIcon name="settings" size={16} color="#64748B" />
                <span>Property Settings</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Quick Switch, Notifications, Owner Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={onSwitchProperty}
            title="Switch Property"
            style={{
              height: '32px',
              padding: '0 9px',
              borderRadius: '8px',
              backgroundColor: '#F8FAFC',
              border: '1px solid var(--color-border)',
              color: 'var(--color-interactive)',
              fontSize: '11px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}
          >
            <AppIcon name="switchProperty" size={14} />
            <span>Switch</span>
          </button>

          {/* Notifications Bell */}
          <div ref={notifRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="icon-btn-header"
              aria-label="Notifications"
              style={{ width: '36px', height: '36px', position: 'relative' }}
            >
              <AppIcon name="bell" size={19} color="#64748B" />
              <span
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: urgentCount > 0 ? '#DC2626' : '#16A34A',
                  border: '2px solid #FFFFFF',
                }}
              />
            </button>

            {notifOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '44px',
                  right: '-38px',
                  width: '295px',
                  maxWidth: 'calc(100vw - 32px)',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-border)',
                  borderRadius: '16px',
                  boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                  zIndex: 100,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '10px 14px',
                    borderBottom: '1px solid var(--color-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#F8FAFC',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                    NOTIFICATIONS
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: urgentCount > 0 ? '#DC2626' : '#16A34A' }}>
                    {urgentCount > 0 ? `${urgentCount} Pending` : 'All Clear'}
                  </span>
                </div>

                {urgentCount > 0 ? (
                  <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
                    {actionItems.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate(item.actionRoute);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '10px 14px',
                          border: 'none',
                          borderBottom: '1px solid var(--color-border-subtle)',
                          backgroundColor: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          cursor: 'pointer',
                        }}
                      >
                        <IconTile
                          name={
                            item.type === 'PAYMENT_DUE'
                              ? 'outstanding'
                              : item.type === 'METER_READING'
                              ? 'electricity'
                              : item.type === 'BILL_READY'
                              ? 'invoice'
                              : 'vacant'
                          }
                          tone={
                            item.type === 'PAYMENT_DUE'
                              ? 'danger'
                              : item.type === 'METER_READING'
                              ? 'warning'
                              : item.type === 'BILL_READY'
                              ? 'active'
                              : 'neutral'
                          }
                          boxSize={32}
                          iconSize={16}
                          radius={9}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '12.5px',
                              fontWeight: 800,
                              color: 'var(--color-text-main)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Room {item.roomNumber} · {item.tenantName}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>{item.reason}</div>
                        </div>
                        <AppIcon name="chevronRight" size={16} color="#94A3B8" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: '18px 14px', textAlign: 'center', color: '#64748B', fontSize: '12px' }}>
                    <AppIcon name="paid" size={22} color="#16A34A" style={{ margin: '0 auto 6px auto' }} />
                    <div style={{ fontWeight: 800, color: 'var(--color-text-main)' }}>All Caught Up</div>
                    <div style={{ fontSize: '11px', marginTop: '2px' }}>No pending notifications right now.</div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            className="user-avatar-circle"
            onClick={onOpenSettings}
            title={`Logged in as ${ownerName || 'Owner'}`}
            style={{
              cursor: 'pointer',
              backgroundColor: '#172D52',
              color: '#FFFFFF',
              width: '34px',
              height: '34px',
              fontSize: '13px',
            }}
          >
            {ownerInitial ? ownerInitial : <AppIcon name="tenantProfile" size={18} color="#FFFFFF" />}
          </div>
        </div>
      </header>

      {/* Ultra-compact Location & Billing Cycle Context Strip */}
      {showContextStrip && (
        <div
          style={{
            padding: '8px 16px 0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11.5px',
              color: '#64748B',
              fontWeight: 500,
              minWidth: 0,
              overflow: 'hidden',
            }}
          >
            <AppIcon name="mapPin" size={14} color="#94A3B8" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {propertyAddress || 'Property Location'}
            </span>
          </div>

          {billingMonth && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#EFF6FF',
                color: 'var(--color-interactive)',
                border: '1px solid #DBEAFE',
                borderRadius: '9999px',
                padding: '2px 9px',
                fontSize: '11px',
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              <AppIcon name="calendar" size={13} color="#2563EB" />
              <span>{billingMonth}</span>
            </span>
          )}
        </div>
      )}
    </>
  );
}
