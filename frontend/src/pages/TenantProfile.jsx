import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppIcon, IconTile } from '../components/AppIcons';
import BottomNav from '../components/BottomNav';
import { tenantAPI } from '../services/api';
import { formatBillingPeriodLabel } from '../utils/dateUtils';

/**
 * Section 8 — Tenant Profile Page
 * Keeps complete tenant details, room info, rent, outstanding balance,
 * electricity billing details, complete payment history, and previous monthly bills
 * neatly organized inside the tenant profile.
 */
export default function TenantProfile() {
  const navigate = useNavigate();
  const { tenantId } = useParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [history, setHistory] = useState(null);
  const [activeTab, setActiveTab] = useState('BILLS'); // 'BILLS' | 'PAYMENTS'
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        const [tenantRes, historyRes] = await Promise.allSettled([
          tenantAPI.getTenantById(tenantId),
          tenantAPI.getTenantHistory(tenantId),
        ]);

        if (!mounted) return;

        const tData = tenantRes.status === 'fulfilled' ? tenantRes.value : null;
        const hData = historyRes.status === 'fulfilled' ? historyRes.value : null;

        if (!tData && !hData) {
          throw new Error('Unable to load tenant profile.');
        }

        setTenant(tData || hData);
        setHistory(hData);
      } catch (err) {
        if (!mounted) return;
        if (err.status === 401) {
          navigate('/login');
          return;
        }
        setError(err?.message || 'Failed to load tenant profile.');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (tenantId) {
      loadProfile();
    }
    return () => {
      mounted = false;
    };
  }, [tenantId, navigate]);

  const billsList = useMemo(() => {
    const raw = history?.bills || history?.records || [];
    return [...raw].reverse(); // Most recent month first
  }, [history]);

  const paymentsList = useMemo(() => {
    if (Array.isArray(history?.payments) && history.payments.length > 0) {
      return history.payments;
    }
    // Fallback: derive payments from bills that have received amounts
    return billsList
      .filter((b) => Number(b.amountReceived || 0) > 0)
      .map((b, idx) => ({
        id: b.id || `pay_${idx}`,
        receiptNumber: b.invoiceNumber || `REC-${idx + 1}`,
        amount: Number(b.amountReceived || 0),
        paymentDate: b.paymentDate || b.billingPeriod || 'Recorded',
        paymentMethod: 'Recorded Payment',
        status: b.status || 'PAID',
        invoiceNumber: b.invoiceNumber,
        billingMonth: b.month,
      }));
  }, [history, billsList]);

  const outstandingBalance = useMemo(() => {
    const latestPending = billsList.find((b) => Number(b.closingDue || 0) > 0);
    if (latestPending) return Number(latestPending.closingDue);
    const currentBal = Number(tenant?.currentBalance ?? history?.currentBalance ?? 0);
    return currentBal > 0 ? currentBal : 0;
  }, [billsList, tenant, history]);

  const advanceBalance = useMemo(() => {
    const latestAdv = billsList.find((b) => Number(b.closingAdvance || 0) > 0);
    if (latestAdv) return Number(latestAdv.closingAdvance);
    const currentBal = Number(tenant?.currentBalance ?? history?.currentBalance ?? 0);
    return currentBal < 0 ? Math.abs(currentBal) : 0;
  }, [billsList, tenant, history]);

  if (loading) {
    return (
      <div className="app-viewport">
        <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '48px 16px', textAlign: 'center', color: '#64748B', fontSize: '13.5px', fontWeight: 600 }}>
            Loading tenant profile...
          </div>
          <BottomNav />
        </div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="app-viewport">
        <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <header className="app-header" style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid var(--color-border)' }}>
            <button type="button" onClick={() => navigate(-1)} className="icon-btn-header" aria-label="Back">
              <AppIcon name="back" size={20} color="#172D52" />
            </button>
            <span style={{ fontSize: '15.5px', fontWeight: 800 }}>Tenant Profile</span>
            <div style={{ width: '36px' }} />
          </header>
          <div style={{ padding: '40px 16px', textAlign: 'center' }}>
            <AppIcon name="outstanding" size={32} color="#DC2626" style={{ margin: '0 auto 10px auto' }} />
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-main)' }}>
              {error || 'Tenant not found'}
            </div>
            <button
              type="button"
              onClick={() => navigate('/tenants')}
              style={{
                marginTop: '14px',
                backgroundColor: 'var(--color-interactive)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 18px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Back to Tenants
            </button>
          </div>
          <BottomNav />
        </div>
      </div>
    );
  }

  const displayName = tenant.fullName || tenant.name || 'Tenant';
  const initials = tenant.initials || displayName.slice(0, 2).toUpperCase();
  const roomNumber = tenant.roomNumber || history?.roomNumber || '';
  const floor = tenant.floor || history?.floor || 'Ground Fl';
  const monthlyRent = Number(tenant.monthlyRent ?? history?.monthlyRent ?? 0);
  const isVacated = tenant.status === 'INACTIVE' || tenant.agreementStatus === 'Vacated';
  const aadhaarNumber = tenant.aadhaarNumber || '';
  const idProofData = tenant.idProofData || '';
  const idProofName = tenant.idProofName || (idProofData ? 'Uploaded ID Proof' : '');
  const idProofType = tenant.idProofType || '';
  const isPdfProof = Boolean(
    idProofData &&
      (idProofType.toLowerCase().includes('pdf') ||
        idProofName.toLowerCase().endsWith('.pdf') ||
        idProofData.startsWith('data:application/pdf'))
  );

  return (
    <div className="app-viewport">
      <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <header
          style={{
            height: '58px',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid var(--color-border)',
            position: 'sticky',
            top: 0,
            zIndex: 40,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button type="button" onClick={() => navigate(-1)} className="icon-btn-header" aria-label="Back">
              <AppIcon name="back" size={19} color="#172D52" />
            </button>
            <span style={{ fontSize: '15.5px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              Tenant Profile
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(
                `/tenants/edit/${encodeURIComponent(tenantId)}${
                  roomNumber ? `?room=${encodeURIComponent(roomNumber)}` : ''
                }`
              )
            }
            style={{
              height: '32px',
              padding: '0 10px',
              borderRadius: '8px',
              backgroundColor: '#EFF6FF',
              border: '1px solid #DBEAFE',
              color: 'var(--color-interactive)',
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer',
            }}
          >
            <AppIcon name="edit" size={14} color="var(--color-interactive)" />
            <span>Edit</span>
          </button>
        </header>

        <main className="app-content" style={{ padding: '16px', gap: '14px', flex: 1, paddingBottom: '96px' }}>
          <div className="page-two-col">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
              {/* 1. Tenant Details & Current Room Card */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '16px',
              boxShadow: 'var(--shadow-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: isVacated ? '#F1F5F9' : '#DBEAFE',
                    color: isVacated ? '#64748B' : '#1E40AF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '16px',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {initials}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <h1 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>{displayName}</h1>
                    <span
                      style={{
                        backgroundColor: isVacated ? '#F1F5F9' : '#DCFCE7',
                        color: isVacated ? '#64748B' : '#166534',
                        padding: '2px 7px',
                        borderRadius: '9999px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                      }}
                    >
                      {isVacated ? 'Vacated' : 'Active'}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                    {roomNumber ? `Room ${roomNumber} • ${floor}` : 'No active room assigned'}
                  </div>
                </div>
              </div>

              {roomNumber && (
                <button
                  type="button"
                  onClick={() => navigate(`/rooms/${encodeURIComponent(roomNumber)}`)}
                  style={{
                    backgroundColor: '#F8FAFC',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--color-interactive)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <AppIcon name="room" size={14} color="var(--color-interactive)" />
                  <span>Room {roomNumber}</span>
                </button>
              )}
            </div>

            {/* Metadata Grid */}
            <div
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '10px',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: '12px',
                color: '#475569',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <AppIcon name="contact" size={13} color="#64748B" /> Mobile
                </span>
                <strong style={{ color: 'var(--color-text-main)' }}>{tenant.mobile || '—'}</strong>
              </div>
              {tenant.email && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <AppIcon name="mail" size={13} color="#64748B" /> Email
                  </span>
                  <strong style={{ color: 'var(--color-text-main)' }}>{tenant.email}</strong>
                </div>
              )}
              {tenant.emergencyContact && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <AppIcon name="outstanding" size={13} color="#64748B" /> Emergency
                  </span>
                  <strong style={{ color: 'var(--color-text-main)' }}>{tenant.emergencyContact}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <AppIcon name="calendar" size={13} color="#64748B" /> Joined Date
                </span>
                <strong style={{ color: 'var(--color-text-main)' }}>{tenant.joinedDate || 'Recently'}</strong>
              </div>
            </div>

            {/* Quick Contact Buttons */}
            {tenant.mobile && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <a
                  href={`tel:${tenant.mobile.replace(/\s+/g, '')}`}
                  className="tenant-btn-sm tenant-btn-light"
                  style={{ textDecoration: 'none' }}
                >
                  <AppIcon name="contact" size={14} />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/${tenant.mobile.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="tenant-btn-sm tenant-btn-whatsapp"
                  style={{ textDecoration: 'none' }}
                >
                  <AppIcon name="whatsapp" size={14} color="#16A34A" />
                  <span>WhatsApp</span>
                </a>
              </div>
            )}
          </div>

          {/* 2. Monthly Rent & Outstanding Balance */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: '14px',
                padding: '13px 14px',
                boxShadow: 'var(--shadow-subtle)',
              }}
            >
              <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>Monthly Rent</div>
              <div className="tabular-nums" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-text-main)', marginTop: '4px' }}>
                ₹{monthlyRent.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                {roomNumber ? `Room ${roomNumber}` : 'Base agreement'}
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: outstandingBalance > 0 ? '1px solid #FECACA' : '1px solid var(--color-border)',
                borderRadius: '14px',
                padding: '13px 14px',
                boxShadow: 'var(--shadow-subtle)',
              }}
            >
              <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                {advanceBalance > 0 ? 'Advance Credit' : 'Outstanding Balance'}
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '20px',
                  fontWeight: 800,
                  color: outstandingBalance > 0 ? '#DC2626' : '#16A34A',
                  marginTop: '4px',
                }}
              >
                ₹{(advanceBalance > 0 ? advanceBalance : outstandingBalance).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '11px', color: outstandingBalance > 0 ? '#DC2626' : '#16A34A', fontWeight: 600, marginTop: '2px' }}>
                {outstandingBalance > 0 ? 'Payment due' : advanceBalance > 0 ? 'Advance carried' : 'All settled'}
              </div>
            </div>
          </div>

          {/* 3. Identity & KYC Documents */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--color-border)',
              borderRadius: '14px',
              padding: '14px',
              boxShadow: 'var(--shadow-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <IconTile name="agreement" tone="active" boxSize={32} iconSize={16} radius={9} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                    Identity & KYC Document
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    Aadhaar & uploaded verification proof
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color: idProofData || aadhaarNumber ? '#166534' : '#64748B',
                  backgroundColor: idProofData || aadhaarNumber ? '#DCFCE7' : '#F1F5F9',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  flexShrink: 0,
                }}
              >
                {idProofData ? 'Document Attached' : aadhaarNumber ? 'Aadhaar Added' : 'Pending'}
              </span>
            </div>

            <div
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '10px',
                padding: '9px 12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12px',
              }}
            >
              <span style={{ color: '#64748B', fontWeight: 600 }}>Aadhaar / ID No.</span>
              <strong className="tabular-nums" style={{ color: aadhaarNumber ? 'var(--color-text-main)' : '#94A3B8' }}>
                {aadhaarNumber || 'Not provided'}
              </strong>
            </div>

            {idProofData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {isPdfProof ? (
                  <div
                    onClick={() => setDocPreviewOpen(true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: '#F8FAFC',
                      cursor: 'pointer',
                    }}
                  >
                    <IconTile name="agreement" tone="danger" boxSize={36} iconSize={18} radius={9} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--color-text-main)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {idProofName}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>PDF Document • Tap to preview</div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => setDocPreviewOpen(true)}
                    style={{
                      borderRadius: '10px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: '#F8FAFC',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                  >
                    <img
                      src={idProofData}
                      alt={idProofName || 'Tenant ID Proof'}
                      style={{
                        width: '100%',
                        maxHeight: '190px',
                        objectFit: 'contain',
                        display: 'block',
                        backgroundColor: '#F1F5F9',
                      }}
                    />
                    <div
                      style={{
                        padding: '6px 10px',
                        borderTop: '1px solid var(--color-border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '11px',
                        color: '#64748B',
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {idProofName}
                      </span>
                      <span style={{ color: 'var(--color-interactive)', fontWeight: 700, flexShrink: 0 }}>
                        Tap to zoom
                      </span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setDocPreviewOpen(true)}
                    className="tenant-btn-sm tenant-btn-light"
                    style={{ flex: 1 }}
                  >
                    <AppIcon name="eye" size={14} />
                    <span>View Document</span>
                  </button>
                  <a
                    href={idProofData}
                    download={idProofName || `tenant-${tenantId}-id-proof.${isPdfProof ? 'pdf' : 'png'}`}
                    className="tenant-btn-sm tenant-btn-light"
                    style={{ flex: 1, textDecoration: 'none' }}
                  >
                    <AppIcon name="download" size={14} />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            ) : (
              <div
                style={{
                  border: '1px dashed #CBD5E1',
                  borderRadius: '10px',
                  padding: '14px 12px',
                  textAlign: 'center',
                  backgroundColor: '#F8FAFC',
                  fontSize: '12px',
                  color: '#64748B',
                  fontWeight: 500,
                }}
              >
                No ID proof document uploaded.
              </div>
            )}
          </div>

            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
              {/* 4. Historical Records Tabs: Previous Monthly Bills & Complete Payment History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('BILLS')}
                className={`filter-tab ${activeTab === 'BILLS' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                <AppIcon name="invoice" size={14} color={activeTab === 'BILLS' ? '#FFFFFF' : '#64748B'} />
                <span>Previous Bills ({billsList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('PAYMENTS')}
                className={`filter-tab ${activeTab === 'PAYMENTS' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                <AppIcon name="expenses" size={14} color={activeTab === 'PAYMENTS' ? '#FFFFFF' : '#64748B'} />
                <span>Payment History ({paymentsList.length})</span>
              </button>
            </div>

            {activeTab === 'BILLS' ? (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-border)',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-subtle)',
                }}
              >
                {billsList.length > 0 ? (
                  billsList.map((b, idx) => {
                    const isPaid =
                      String(b.status || '').toUpperCase() === 'PAID' ||
                      String(b.status || '').toUpperCase() === 'SETTLED';
                    const isHistorical = String(b.invoiceNumber || '').startsWith('HIST-');

                    return (
                      <div
                        key={b.id || idx}
                        onClick={() => {
                          if (b.invoiceNumber && !isHistorical) {
                            navigate(`/bills/receipt?invoiceNumber=${encodeURIComponent(b.invoiceNumber)}`);
                          }
                        }}
                        style={{
                          padding: '12px 14px',
                          borderBottom: idx < billsList.length - 1 ? '1px solid var(--color-border-subtle)' : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          cursor: b.invoiceNumber && !isHistorical ? 'pointer' : 'default',
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                              {formatBillingPeriodLabel(b.billingPeriod, b.billingMonth || b.month) || 'Monthly Cycle'}
                            </span>
                            {isHistorical && (
                              <span
                                style={{
                                  fontSize: '9.5px',
                                  fontWeight: 700,
                                  color: '#475569',
                                  backgroundColor: '#F1F5F9',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                }}
                              >
                                History
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>
                            Rent ₹{Number(b.monthlyRent || 0).toLocaleString('en-IN')}
                            {b.unitsConsumed != null
                              ? ` • Elec ${b.unitsConsumed}u (₹${Number(b.electricityAmount || 0).toLocaleString('en-IN')})`
                              : ''}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                            ₹{Number(b.amountPayable ?? b.totalBill ?? 0).toLocaleString('en-IN')}
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: '2px',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              fontSize: '9.5px',
                              fontWeight: 800,
                              backgroundColor: isPaid ? '#DCFCE7' : '#FEE2E2',
                              color: isPaid ? '#166534' : '#DC2626',
                            }}
                          >
                            {isPaid ? 'PAID' : b.status || 'DUE'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px' }}>
                    No monthly bills recorded yet for this tenant.
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-border)',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-subtle)',
                }}
              >
                {paymentsList.length > 0 ? (
                  paymentsList.map((p, idx) => {
                    const isHistRec = String(p.receiptNumber || '').startsWith('REC-HIST-');
                    return (
                      <div
                        key={p.id || idx}
                        onClick={() => {
                          if (p.receiptNumber && !isHistRec) {
                            navigate(`/payments/success?receiptNumber=${encodeURIComponent(p.receiptNumber)}`);
                          }
                        }}
                        style={{
                          padding: '12px 14px',
                          borderBottom: idx < paymentsList.length - 1 ? '1px solid var(--color-border-subtle)' : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          cursor: p.receiptNumber && !isHistRec ? 'pointer' : 'default',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                          <IconTile name="paid" tone="success" boxSize={32} iconSize={16} radius={9} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                              {p.paymentDate || 'Recorded'} • {p.paymentMethod || 'Payment'}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '1px' }}>
                              {p.receiptNumber || 'Verified'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <span className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: '#16A34A' }}>
                            +₹{Number(p.amount || 0).toLocaleString('en-IN')}
                          </span>
                          {!isHistRec && p.receiptNumber && <AppIcon name="chevronRight" size={14} color="#94A3B8" />}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '24px 16px', textAlign: 'center', color: '#64748B', fontSize: '12.5px' }}>
                    No payment transactions logged yet for this tenant.
                  </div>
                )}
              </div>
            )}
          </div>
            </div>
          </div>
        </main>

        <BottomNav />

        {docPreviewOpen && idProofData && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="ID Proof Document Preview"
            onClick={() => setDocPreviewOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.78)',
              zIndex: 1200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '560px',
                maxHeight: '88vh',
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 800,
                      color: 'var(--color-text-main)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {idProofName}
                  </div>
                  {aadhaarNumber && (
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Aadhaar / ID: {aadhaarNumber}</div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <a
                    href={idProofData}
                    download={idProofName || `tenant-${tenantId}-id-proof.${isPdfProof ? 'pdf' : 'png'}`}
                    className="tenant-btn-sm tenant-btn-light"
                    style={{ textDecoration: 'none', padding: '5px 10px' }}
                  >
                    <AppIcon name="download" size={14} />
                    <span>Download</span>
                  </a>
                  <button
                    type="button"
                    data-modal-close="true"
                    aria-label="Close"
                    onClick={() => setDocPreviewOpen(false)}
                    className="icon-btn-header"
                  >
                    <AppIcon name="close" size={18} color="#64748B" />
                  </button>
                </div>
              </div>

              <div
                style={{
                  padding: '12px',
                  backgroundColor: '#F8FAFC',
                  overflow: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '280px',
                }}
              >
                {isPdfProof ? (
                  <iframe
                    src={idProofData}
                    title={idProofName || 'ID Proof PDF'}
                    style={{ width: '100%', height: '65vh', border: 'none', borderRadius: '8px', backgroundColor: '#FFFFFF' }}
                  />
                ) : (
                  <img
                    src={idProofData}
                    alt={idProofName || 'ID Proof'}
                    style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: '8px' }}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
