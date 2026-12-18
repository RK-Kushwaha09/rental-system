import React from 'react';
import { AppIcon, IconTile } from '../AppIcons';

/**
 * Section 3 — Property Health Overview
 * 2-column grid on mobile, 4-column balanced row on desktop.
 * Displays: Monthly Collection, Outstanding Amount, Occupied Rooms, Vacant Rooms.
 */
export default function PropertyHealthGrid({ financials, onNavigate }) {
  const {
    collected = 0,
    outstanding = 0,
    overdue = 0,
    pendingDuesCount = 0,
    occupiedCount = 0,
    vacantCount = 0,
    totalUnits = 0,
    occupancyPercent = 0,
    collectionRate = 0,
  } = financials || {};

  const hasOutstanding = outstanding > 0;
  const hasVacant = vacantCount > 0;

  return (
    <section aria-label="Property Health Overview" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-main)', letterSpacing: '0.04em' }}>
          PROPERTY HEALTH OVERVIEW
        </span>
      </div>

      <div className="dashboard-kpi-grid">
        {/* KPI 1: Monthly Collection */}
        <div
          onClick={() => onNavigate('/bills')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '14px',
            boxShadow: 'var(--shadow-subtle)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>Monthly Collection</span>
            <IconTile name="collection" tone="neutral" boxSize={30} iconSize={16} radius={8} />
          </div>

          <div className="tabular-nums" style={{ fontSize: '23px', fontWeight: 900, color: 'var(--color-text-main)', lineHeight: '1.1' }}>
            ₹{Number(collected).toLocaleString('en-IN')}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: '#16A34A', fontWeight: 700 }}>
            <AppIcon name="financialActivity" size={14} color="#16A34A" />
            <span>{collectionRate > 0 ? `${collectionRate}% on track` : 'Collected'}</span>
          </div>
        </div>

        {/* KPI 2: Outstanding Amount */}
        <div
          onClick={() => onNavigate('/bills')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '14px',
            boxShadow: 'var(--shadow-subtle)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>Outstanding</span>
            <IconTile
              name="outstanding"
              tone={hasOutstanding ? 'danger' : 'neutral'}
              boxSize={30}
              iconSize={16}
              radius={8}
            />
          </div>

          <div
            className="tabular-nums"
            style={{
              fontSize: '23px',
              fontWeight: 900,
              color: hasOutstanding ? '#DC2626' : 'var(--color-text-main)',
              lineHeight: '1.1',
            }}
          >
            ₹{Number(outstanding).toLocaleString('en-IN')}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11.5px',
              color: hasOutstanding ? '#DC2626' : '#16A34A',
              fontWeight: 700,
            }}
          >
            {hasOutstanding ? (
              <>
                <AppIcon name="pendingAction" size={14} color="#DC2626" />
                <span>
                  {overdue > 0
                    ? `₹${Number(overdue).toLocaleString('en-IN')} overdue`
                    : `${pendingDuesCount || 1} pending ${pendingDuesCount === 1 ? 'bill' : 'bills'}`}
                </span>
              </>
            ) : (
              <>
                <AppIcon name="check" size={14} color="#16A34A" />
                <span>All dues settled</span>
              </>
            )}
          </div>
        </div>

        {/* KPI 3: Occupied Rooms */}
        <div
          onClick={() => onNavigate('/rooms')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '14px',
            boxShadow: 'var(--shadow-subtle)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>Occupied Rooms</span>
            <IconTile name="occupiedRoom" tone="active" boxSize={30} iconSize={16} radius={8} />
          </div>

          <div className="tabular-nums" style={{ fontSize: '23px', fontWeight: 900, color: 'var(--color-text-main)', lineHeight: '1.1' }}>
            {occupiedCount}
            <span style={{ fontSize: '15px', color: '#64748B', fontWeight: 600 }}>/{totalUnits}</span>
          </div>

          <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
            {occupancyPercent}% occupancy
          </div>
        </div>

        {/* KPI 4: Vacant Rooms */}
        <div
          onClick={() => onNavigate('/rooms')}
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '14px',
            boxShadow: 'var(--shadow-subtle)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>Vacant Rooms</span>
            <IconTile
              name="vacantRoom"
              tone={hasVacant ? 'warning' : 'neutral'}
              boxSize={30}
              iconSize={16}
              radius={8}
            />
          </div>

          <div
            className="tabular-nums"
            style={{
              fontSize: '23px',
              fontWeight: 900,
              color: hasVacant ? '#D97706' : 'var(--color-text-main)',
              lineHeight: '1.1',
            }}
          >
            {vacantCount}
          </div>

          <div style={{ fontSize: '11.5px', color: hasVacant ? '#B45309' : '#64748B', fontWeight: 600 }}>
            {hasVacant ? 'Ready for onboarding' : '100% occupied'}
          </div>
        </div>
      </div>
    </section>
  );
}
