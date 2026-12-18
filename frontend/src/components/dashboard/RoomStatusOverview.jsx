import React from 'react';
import { AppIcon } from '../AppIcons';

/**
 * Section 5 — Room Status Overview
 * Compact, scannable room list with Room number, Tenant name, Monthly rent,
 * Electricity reading status/last reading, Payment status badge, and right arrow.
 */
export default function RoomStatusOverview({ rooms = [], onNavigate }) {
  const MAX_VISIBLE = 5;
  const visibleRooms = rooms.slice(0, MAX_VISIBLE);

  return (
    <section aria-label="Room Status Overview" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-main)', letterSpacing: '0.04em' }}>
          ROOM STATUS OVERVIEW
        </span>

        <button
          type="button"
          onClick={() => onNavigate('/rooms')}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            fontSize: '12px',
            fontWeight: 700,
            color: 'var(--color-interactive)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
          }}
        >
          <span>View All Rooms ({rooms.length})</span>
          <AppIcon name="chevronRight" size={16} color="#2563EB" />
        </button>
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-subtle)',
        }}
      >
        {visibleRooms.length > 0 ? (
          <>
            {visibleRooms.map((room, idx) => (
              <div
                key={room.roomId || room.roomNumber}
                onClick={() => onNavigate(`/rooms/${encodeURIComponent(room.roomNumber)}`)}
                style={{
                  padding: '11px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  borderBottom:
                    idx < visibleRooms.length - 1 || rooms.length > MAX_VISIBLE
                      ? '1px solid var(--color-border-subtle)'
                      : 'none',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#F8FAFC';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: room.isVacant ? '#F1F5F9' : '#EFF6FF',
                      border: `1px solid ${room.isVacant ? '#E2E8F0' : '#DBEAFE'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 900,
                        color: room.isVacant ? '#64748B' : 'var(--color-interactive)',
                      }}
                    >
                      {room.roomNumber}
                    </span>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 800,
                        color: room.isVacant ? '#64748B' : 'var(--color-text-main)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Room {room.roomNumber} <span style={{ color: '#CBD5E1', fontWeight: 500 }}>|</span> {room.tenantName}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '1px' }}>
                      <span className="tabular-nums">₹{Number(room.monthlyRent || 0).toLocaleString('en-IN')}/month</span>
                      {!room.isVacant && room.subMeterReading != null && !room.readingNeeded && (
                        <span> · {Math.round(room.subMeterReading)} kWh</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <span
                    style={{
                      backgroundColor: room.paymentBadge.bg,
                      color: room.paymentBadge.color,
                      borderRadius: '9999px',
                      padding: '3px 8px',
                      fontSize: '10.5px',
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {room.paymentBadge.label}
                  </span>
                  <AppIcon name="chevronRight" size={16} color="#94A3B8" />
                </div>
              </div>
            ))}

            {rooms.length > MAX_VISIBLE && (
              <button
                type="button"
                onClick={() => onNavigate('/rooms')}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  backgroundColor: '#F8FAFC',
                  border: 'none',
                  color: 'var(--color-interactive)',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                }}
              >
                <span>View All {rooms.length} Rooms</span>
                <AppIcon name="chevronRight" size={16} color="#2563EB" />
              </button>
            )}
          </>
        ) : (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>
            <AppIcon name="vacant" size={22} color="#94A3B8" style={{ margin: '0 auto 6px auto' }} />
            <div style={{ fontWeight: 800, color: 'var(--color-text-main)' }}>No rooms added yet.</div>
          </div>
        )}
      </div>
    </section>
  );
}
