import React from 'react';
import { AppIcon, IconTile } from '../AppIcons';

/**
 * Section 6 — Recent Financial Activity
 * Displays latest 5 relevant transactions cleanly:
 * Tenant name · Room number | Date · Payment method | +₹Amount · PAID
 */
export default function RecentFinancialActivity({ transactions = [], onNavigate }) {
  const latestFive = transactions.slice(0, 5);

  return (
    <section aria-label="Recent Financial Activity" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-main)', letterSpacing: '0.04em' }}>
          RECENT FINANCIAL ACTIVITY
        </span>

        <button
          type="button"
          onClick={() => onNavigate('/bills#ledger')}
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
          <span>View Complete Ledger</span>
          <AppIcon name="chevronRight" size={16} color="#2563EB" />
        </button>
      </div>

      {latestFive.length > 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-subtle)',
          }}
        >
          {latestFive.map((txn, idx) => {
            const isSettled =
              !txn.status ||
              txn.status.toUpperCase().includes('PAID') ||
              txn.status.toUpperCase().includes('SETTLED');

            return (
              <div
                key={txn.id || idx}
                onClick={() => {
                  if (txn.receiptNumber && !String(txn.receiptNumber).startsWith('REC-HIST-')) {
                    onNavigate(`/payments/success?receiptNumber=${encodeURIComponent(txn.receiptNumber)}`);
                  } else if (txn.tenantId) {
                    onNavigate(`/tenants/${encodeURIComponent(txn.tenantId)}`);
                  } else {
                    onNavigate('/bills#ledger');
                  }
                }}
                style={{
                  padding: '11px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  borderBottom: idx < latestFive.length - 1 ? '1px solid var(--color-border-subtle)' : 'none',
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
                  <IconTile
                    name={isSettled ? 'payment' : 'pendingAction'}
                    tone={isSettled ? 'success' : 'warning'}
                    boxSize={34}
                    iconSize={18}
                    radius={10}
                  />

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 800,
                        color: 'var(--color-text-main)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {txn.tenantName}
                      {txn.roomNumber ? ` · Room ${txn.roomNumber}` : ''}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: '#64748B',
                        marginTop: '1px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {txn.date} · {txn.method}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: '#16A34A' }}>
                    +₹{Number(txn.amount || 0).toLocaleString('en-IN')}
                  </div>
                  <span
                    style={{
                      display: 'inline-block',
                      marginTop: '2px',
                      backgroundColor: isSettled ? '#DCFCE7' : '#FEF3C7',
                      color: isSettled ? '#166534' : '#B45309',
                      borderRadius: '4px',
                      padding: '1px 6px',
                      fontSize: '10px',
                      fontWeight: 800,
                    }}
                  >
                    {isSettled ? 'PAID' : txn.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--color-border)',
            borderRadius: '16px',
            padding: '22px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '8px',
            boxShadow: 'var(--shadow-subtle)',
          }}
        >
          <IconTile name="financialActivity" tone="neutral" boxSize={38} iconSize={19} radius={10} />
          <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
            No Payment Receipts Yet
          </div>
          <div style={{ fontSize: '12px', color: '#64748B', maxWidth: '280px', lineHeight: '1.4' }}>
            Recorded rent and electricity receipts will appear here once payments are logged.
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/payments/record')}
            style={{
              marginTop: '4px',
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 16px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Record Payment
          </button>
        </div>
      )}
    </section>
  );
}
