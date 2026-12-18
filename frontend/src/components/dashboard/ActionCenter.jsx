import React from 'react';
import { AppIcon, IconTile } from '../AppIcons';

/**
 * Section 4 — Grouped Action Center
 * Eliminates repetitive per-room cards by grouping related pending tasks:
 * 1. Overdue / Pending Rent Payments
 * 2. Electricity Readings Pending (ONE compact grouped card + "Manage Readings" CTA)
 * 3. Bills Awaiting Generation (ONE compact grouped card)
 * 4. Vacant Rooms (compact onboarding card)
 */
export default function ActionCenter({ actionItems = [], onNavigate }) {
  const paymentItems = actionItems.filter((i) => i.type === 'PAYMENT_DUE');
  const readingItems = actionItems.filter((i) => i.type === 'METER_READING');
  const billReadyItems = actionItems.filter((i) => i.type === 'BILL_READY');
  const vacantItems = actionItems.filter((i) => i.type === 'VACANT_ROOM');

  const totalPendingCount = actionItems.length;
  const hasOverduePayment = paymentItems.some((i) => i.isOverdue);
  const totalDueAmount = paymentItems.reduce((sum, i) => sum + Number(i.amount || 0), 0);

  return (
    <section aria-label="Action Center" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor:
                hasOverduePayment ? '#DC2626' : totalPendingCount > 0 ? '#D97706' : '#16A34A',
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-main)', letterSpacing: '0.04em' }}>
            ACTION CENTER
          </span>
        </div>

        <span
          style={{
            fontSize: '11px',
            fontWeight: 800,
            color: hasOverduePayment ? '#DC2626' : totalPendingCount > 0 ? '#B45309' : '#16A34A',
            backgroundColor: hasOverduePayment ? '#FEE2E2' : totalPendingCount > 0 ? '#FEF3C7' : '#DCFCE7',
            padding: '2px 8px',
            borderRadius: '9999px',
          }}
        >
          {totalPendingCount > 0 ? `${totalPendingCount} Pending` : 'All Clear'}
        </span>
      </div>

      {totalPendingCount > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* 1. Grouped Rent Payments Pending / Overdue */}
          {paymentItems.length > 0 && (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: hasOverduePayment ? '1px solid #FCA5A5' : '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '14px 16px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                  <IconTile
                    name="pendingAction"
                    tone={hasOverduePayment ? 'danger' : 'warning'}
                    boxSize={36}
                    iconSize={18}
                    radius={10}
                  />

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      {paymentItems.length === 1
                        ? `Room ${paymentItems[0].roomNumber} · ${paymentItems[0].tenantName}`
                        : `Rent Payments · ${paymentItems.length} Rooms Pending`}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                      {paymentItems.length === 1
                        ? `${paymentItems[0].reason} · ${paymentItems[0].billingMonth}`
                        : paymentItems.map((i) => `Room ${i.roomNumber}`).join(' · ')}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="tabular-nums" style={{ fontSize: '16px', fontWeight: 900, color: '#DC2626' }}>
                    ₹{totalDueAmount.toLocaleString('en-IN')}
                  </div>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      color: hasOverduePayment ? '#DC2626' : '#B45309',
                      backgroundColor: hasOverduePayment ? '#FEE2E2' : '#FEF3C7',
                      padding: '1px 6px',
                      borderRadius: '4px',
                    }}
                  >
                    {hasOverduePayment ? 'OVERDUE' : 'DUE'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {paymentItems.length === 1 && paymentItems[0].mobile && (
                  <>
                    <a
                      href={`https://wa.me/91${paymentItems[0].mobile.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Hello ${paymentItems[0].tenantName || 'Tenant'}, reminder for Room ${paymentItems[0].roomNumber} (${paymentItems[0].billingMonth || 'Current'}) dues of ₹${Number(paymentItems[0].amount || 0).toLocaleString('en-IN')}.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Send WhatsApp Reminder"
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        color: '#16A34A',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        flexShrink: 0,
                      }}
                    >
                      <AppIcon name="whatsapp" size={18} color="#16A34A" />
                    </a>
                    <a
                      href={`tel:+91${paymentItems[0].mobile.replace(/\D/g, '')}`}
                      title="Call Tenant"
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        color: '#64748B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        flexShrink: 0,
                      }}
                    >
                      <AppIcon name="contact" size={18} color="#2563EB" />
                    </a>
                  </>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      paymentItems.length === 1 ? paymentItems[0].actionRoute : '/bills?filter=PENDING'
                    )
                  }
                  style={{
                    flex: 1,
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <span>{paymentItems.length === 1 ? 'Collect Payment' : 'Manage Pending Dues'}</span>
                  <AppIcon name="arrowRight" size={16} color="#FFFFFF" />
                </button>
              </div>
            </div>
          )}

          {/* 2. ONE Compact Grouped Card for Electricity Readings Pending */}
          {readingItems.length > 0 && (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '14px 16px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0, flex: 1 }}>
                  <IconTile
                    name="electricity"
                    tone="warning"
                    boxSize={36}
                    iconSize={18}
                    radius={10}
                  />

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                        Electricity Readings
                      </span>
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 800,
                          color: '#B45309',
                          backgroundColor: '#FEF3C7',
                          padding: '2px 7px',
                          borderRadius: '9999px',
                        }}
                      >
                        {readingItems.length} {readingItems.length === 1 ? 'Room' : 'Rooms'} Pending
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: '#64748B',
                        marginTop: '4px',
                        lineHeight: '1.45',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {readingItems.map((item, idx) => (
                        <React.Fragment key={item.id}>
                          <button
                            type="button"
                            onClick={() => onNavigate(item.actionRoute)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              fontSize: '12px',
                              fontWeight: 600,
                              color: '#475569',
                              cursor: 'pointer',
                            }}
                          >
                            Room {item.roomNumber}
                          </button>
                          {idx < readingItems.length - 1 && <span style={{ color: '#CBD5E1' }}>·</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    readingItems.length === 1 ? readingItems[0].actionRoute : '/bills?filter=METER'
                  )
                }
                style={{
                  width: '100%',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--color-interactive)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <span>Manage Readings</span>
                <AppIcon name="arrowRight" size={16} color="#FFFFFF" />
              </button>
            </div>
          )}

          {/* 3. ONE Compact Grouped Card for Bills Awaiting Generation */}
          {billReadyItems.length > 0 && (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '14px 16px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <IconTile
                  name="invoice"
                  tone="active"
                  boxSize={36}
                  iconSize={18}
                  radius={10}
                />

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      Bills Ready to Generate
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 800,
                        color: 'var(--color-interactive)',
                        backgroundColor: '#EFF6FF',
                        padding: '2px 7px',
                        borderRadius: '9999px',
                      }}
                    >
                      {billReadyItems.length} {billReadyItems.length === 1 ? 'Room' : 'Rooms'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '3px' }}>
                    {billReadyItems.map((i) => `Room ${i.roomNumber}`).join(' · ')}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    billReadyItems.length === 1 ? billReadyItems[0].actionRoute : '/bills'
                  )
                }
                style={{
                  width: '100%',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--color-interactive)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                }}
              >
                <span>Generate Bills</span>
                <AppIcon name="arrowRight" size={16} color="#FFFFFF" />
              </button>
            </div>
          )}

          {/* 4. Compact Vacant Room Onboarding Card */}
          {vacantItems.length > 0 && (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '14px 16px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                <IconTile
                  name="vacantRoom"
                  tone="neutral"
                  boxSize={36}
                  iconSize={18}
                  radius={10}
                />

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                    {vacantItems.length === 1
                      ? `Room ${vacantItems[0].roomNumber}`
                      : `${vacantItems.length} Vacant Rooms`}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '1px' }}>
                    {vacantItems.length === 1
                      ? 'Vacant · Ready for Onboarding'
                      : vacantItems.map((i) => `Room ${i.roomNumber}`).join(' · ')}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(vacantItems[0].actionRoute)}
                style={{
                  height: '34px',
                  padding: '0 12px',
                  borderRadius: '9px',
                  backgroundColor: '#0F172A',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                Onboard Tenant
              </button>
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '16px',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: 'var(--shadow-subtle)',
          }}
        >
          <IconTile name="paid" tone="success" boxSize={36} iconSize={19} radius={10} />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#166534' }}>
              All Caught Up!
            </div>
            <div style={{ fontSize: '12px', color: '#15803D', marginTop: '1px' }}>
              No pending readings, overdue rents, or unbilled rooms.
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
