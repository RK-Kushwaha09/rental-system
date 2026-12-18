import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, Loader2 } from 'lucide-react';
import { AppIcon, IconTile } from '../components/AppIcons';
import { usePropertySetup } from '../context/PropertySetupContext';
import { billingAPI } from '../services/api';

export default function BillReceipt() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { propertyName: setupPropName, owner: setupOwner } = usePropertySetup();

  const invoiceNumberParam = searchParams.get('invoiceNumber');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [copiedVpa, setCopiedVpa] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchInvoiceData() {
      setLoading(true);
      setError('');
      try {
        let invNumber = invoiceNumberParam;
        if (!invNumber || invNumber === 'undefined' || invNumber === 'null') {
          const dash = await billingAPI.getBillsDashboard();
          if (dash?.actionableBills?.length > 0) {
            invNumber = dash.actionableBills[0].invoiceNumber || dash.actionableBills[0].invoiceRef;
          } else if (dash?.paidBills?.length > 0) {
            invNumber = dash.paidBills[0].invoiceNumber || dash.paidBills[0].invoiceRef;
          }
        }

        if (!invNumber) {
          throw new Error('No invoice found to display.');
        }

        const data = await billingAPI.getInvoice(invNumber);
        if (!isMounted) return;
        setInvoice(data);
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to load invoice receipt:', err);
        setError(err.message || 'Invoice could not be loaded.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchInvoiceData();
    return () => {
      isMounted = false;
    };
  }, [invoiceNumberParam]);

  const handleCopyVpa = () => {
    if (invoice?.landlordVpa) {
      navigator.clipboard?.writeText(invoice.landlordVpa);
      setCopiedVpa(true);
      setTimeout(() => setCopiedVpa(false), 2000);
    }
  };

  const prevReading = Number(invoice?.powerReadingPrev ?? 0);
  const currReading = Number(invoice?.powerReadingCurr ?? 0);
  const powerUnits = Number(invoice?.powerUnits ?? Math.max(0, currReading - prevReading));
  const powerRate = Number(invoice?.powerRate ?? 0);
  const powerAmount = Number(invoice?.powerAmount ?? Math.round(powerUnits * powerRate));
  const baseRent = Number(invoice?.baseRent ?? 0);
  const currentSubtotal = baseRent + powerAmount;
  const rawPastArrears = Number(invoice?.pastArrears ?? 0);
  const backendPayable = Number(invoice?.amountPayable ?? invoice?.totalPayable ?? 0);

  const pastArrears = rawPastArrears !== 0
    ? rawPastArrears
    : (backendPayable > 0 && backendPayable !== currentSubtotal
        ? (backendPayable - currentSubtotal)
        : 0);

  const totalPayable = backendPayable > 0 ? backendPayable : Math.max(0, currentSubtotal + pastArrears);
  const isPaidInvoice = invoice?.status === 'PAID' || (Number(invoice?.closingDue ?? 0) === 0 && Number(invoice?.amountReceived || 0) > 0);
  const amountReceived = Number(invoice?.amountReceived || 0);
  const advAmt = Number(invoice?.closingAdvance || (amountReceived > totalPayable ? amountReceived - totalPayable : 0));
  const dueAmt = Number(invoice?.closingDue ?? Math.max(0, totalPayable - amountReceived));
  const hasElectricity = powerAmount > 0 || powerUnits > 0 || currReading > 0 || prevReading > 0;
  const displayIssueDate = invoice?.generatedAt ? String(invoice.generatedAt).split('•')[0].trim() : '';

  const handleShareWhatsApp = () => {
    if (!invoice) return;
    const tenantPhone = (invoice.tenant?.mobile || '').replace(/\D/g, '');
    const rateStr = powerRate % 1 === 0 ? powerRate.toFixed(0) : powerRate.toFixed(2);
    const lines = [
      `*Rent Invoice ${invoice.invoiceNumber}*`,
      `Property: ${invoice.propertyName || setupPropName || 'Property'}`,
      `Tenant: ${invoice.tenant?.fullName || 'Tenant'} (Room ${invoice.tenant?.unitNumber || ''})`,
      `Period: ${invoice.billingPeriod || ''}`,
      `Monthly Room Rent: ₹${baseRent.toLocaleString('en-IN')}`,
    ];
    if (hasElectricity) {
      lines.push(
        `Electricity Bill: ₹${powerAmount.toLocaleString('en-IN')}`,
        `  • Meter: #${invoice.tenant?.unitNumber ? `E-${invoice.tenant.unitNumber}` : 'METER'}`,
        `  • Prev Reading: ${prevReading} kWh | Curr Reading: ${currReading} kWh`,
        `  • Calculation: ${currReading} - ${prevReading} = ${powerUnits} units × ₹${rateStr}/unit = ₹${powerAmount.toLocaleString('en-IN')}`,
      );
    }
    if (pastArrears > 0) {
      lines.push(`Previous Due: +₹${pastArrears.toLocaleString('en-IN')}`);
    } else if (pastArrears < 0) {
      lines.push(`Previous Advance: -₹${Math.abs(pastArrears).toLocaleString('en-IN')}`);
    }
    lines.push(`Total Payable: ₹${totalPayable.toLocaleString('en-IN')}`);
    if (isPaidInvoice) {
      lines.push(`Status: PAID${invoice.paymentDate ? ` on ${invoice.paymentDate}` : ''}${invoice.paymentMethod ? ` via ${invoice.paymentMethod}` : ''}`);
    } else {
      lines.push(`Due Date: ${invoice.dueDate || 'On receipt'}`);
      if (invoice.landlordVpa) {
        lines.push(`UPI Payment: ${invoice.landlordVpa}`);
      }
    }
    const text = lines.filter(Boolean).join('\n');
    const url = tenantPhone
      ? `https://wa.me/91${tenantPhone.slice(-10)}?text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="app-viewport">
      <div className="app-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <header
          className="no-print"
          style={{
            height: '60px',
            padding: '0 16px',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="icon-btn-header"
              onClick={() => navigate('/bills')}
              aria-label="Back to Bills"
            >
              <AppIcon name="back" size={20} color="#172D52" />
            </button>
            <h1 style={{ fontSize: '17px', fontWeight: 700 }}>Bill Receipt</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {invoice?.tenant?.unitNumber && (
              <button
                type="button"
                onClick={() => navigate(`/rooms/${encodeURIComponent(invoice.tenant.unitNumber)}?history=edit`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#EFF6FF',
                  color: 'var(--color-interactive)',
                  border: '1px solid #BFDBFE',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Edit Bill & History"
              >
                <AppIcon name="edit" size={13} color="var(--color-interactive)" />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              className="icon-btn-header"
              onClick={() => navigate('/bills')}
              aria-label="Close"
            >
              <AppIcon name="close" size={20} color="#172D52" />
            </button>
            <div className="user-avatar-circle">
              <AppIcon name="tenantProfile" size={18} color="#FFFFFF" />
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="app-content" style={{ padding: '16px', gap: '14px', flex: 1, paddingBottom: '30px' }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '12px' }}>
              <Loader2 size={32} className="animate-spin" color="var(--color-interactive)" />
              <div style={{ fontSize: '14px', color: '#64748B', fontWeight: 600 }}>Loading invoice...</div>
            </div>
          ) : error || !invoice ? (
            <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '14px', padding: '24px 16px', textAlign: 'center' }}>
              <AppIcon name="overdue" size={32} color="#DC2626" style={{ margin: '0 auto 8px auto' }} />
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#991B1B' }}>{error || 'Invoice not found'}</div>
              <p style={{ fontSize: '13px', color: '#64748B', marginTop: '6px' }}>
                Please generate a bill first from the Bill Creator.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/bills/create')}
                style={{ marginTop: '16px', fontSize: '13.5px' }}
              >
                Generate Bill
              </button>
            </div>
          ) : (
            <>
              {/* Top Status Banner Card */}
              <div
                style={{
                  backgroundColor: isPaidInvoice ? '#F0F9FF' : '#FEF2F2',
                  border: `1px solid ${isPaidInvoice ? '#BAE6FD' : '#FECACA'}`,
                  borderRadius: '14px',
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <IconTile
                  name={isPaidInvoice ? 'paid' : 'overdue'}
                  tone={isPaidInvoice ? 'success' : 'danger'}
                  boxSize={36}
                  iconSize={18}
                  radius={9999}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: isPaidInvoice ? '#16A34A' : '#DC2626', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    • {isPaidInvoice ? 'PAID' : (invoice.status || 'DUE')}
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginTop: '1px' }}>
                    {invoice.invoiceNumber}
                  </div>
                  {displayIssueDate && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>
                      <AppIcon name="calendar" size={12} color="#64748B" />
                      <span>Generated on {displayIssueDate}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Clean Receipt Card */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--color-border)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-subtle)',
                }}
              >
                {/* Top Blue Accent Bar */}
                <div style={{ height: '4px', backgroundColor: '#2563EB' }} />

                <div style={{ padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* 1. Property Header */}
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      RENT RECEIPT
                    </div>
                    <h2 style={{ fontSize: '20px', fontWeight: 900, color: '#0F172A', marginTop: '2px', lineHeight: 1.2 }}>
                      {invoice.propertyName || setupPropName || 'Property'}
                    </h2>
                    {invoice.propertyAddress && (
                      <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                        {invoice.propertyAddress}
                      </div>
                    )}
                  </div>

                  {/* Owner Info Strip */}
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                    }}
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#0F172A', fontWeight: 700 }}>
                      <AppIcon name="tenantProfile" size={14} color="#2563EB" />
                      <span>{invoice.ownerName || setupOwner?.fullName || 'Property Owner'} (Owner)</span>
                    </div>
                    {invoice.ownerPhone && (
                      <span className="tabular-nums" style={{ color: '#2563EB', fontWeight: 700 }}>
                        {invoice.ownerPhone}
                      </span>
                    )}
                  </div>

                  {/* 2. Tenant, Room, Billing Period & Payment Status Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: '12px',
                      backgroundColor: '#F8FAFC',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                        TENANT NAME
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                        {invoice.tenant?.fullName || 'Tenant'}
                      </div>
                      {invoice.tenant?.mobile && (
                        <div style={{ fontSize: '11px', color: '#64748B', marginTop: '1px' }}>
                          {invoice.tenant.mobile}
                        </div>
                      )}
                    </div>

                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                        ROOM
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                        Room {invoice.tenant?.unitNumber || '—'}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748B', marginTop: '1px' }}>
                        {invoice.tenant?.floor ? `${invoice.tenant.floor} • ` : ''}Residential
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                        BILLING PERIOD
                      </div>
                      <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                        {invoice.billingPeriod || (invoice.billingMonth ? `${invoice.billingMonth}` : 'Monthly Cycle')}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '10px', fontWeight: 800, color: '#64748B', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                        PAYMENT STATUS
                      </div>
                      <div
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 800,
                          color: isPaidInvoice ? '#16A34A' : '#DC2626',
                          marginTop: '2px',
                        }}
                      >
                        {isPaidInvoice
                          ? (advAmt > 0 ? `Paid (+₹${advAmt.toLocaleString('en-IN')} Adv)` : 'Paid & Settled')
                          : `Due: ${invoice.dueDate || 'On Receipt'}`}
                      </div>
                    </div>
                  </div>

                  {/* 3. Bill Breakdown Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ flex: 1, height: '1px', backgroundColor: '#E2E8F0' }} />
                    <span style={{ fontSize: '10px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      BILL BREAKDOWN
                    </span>
                    <div style={{ flex: 1, height: '1px', backgroundColor: '#E2E8F0' }} />
                  </div>

                  {/* Line Item 1: Monthly Room Rent */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <IconTile name="property" tone="active" boxSize={32} iconSize={16} radius={9} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0F172A' }}>
                          1. Monthly Room Rent
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                          {invoice.billingPeriod || (invoice.billingMonth ? `${invoice.billingMonth}` : 'Monthly Cycle')}
                        </div>
                      </div>
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                      ₹{baseRent.toLocaleString('en-IN')}.00
                    </div>
                  </div>

                  {/* Line Item 2: Electricity Bill + Calculation Breakdown */}
                  {hasElectricity && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                          <IconTile name="electricity" tone="active" boxSize={32} iconSize={16} radius={9} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#0F172A' }}>
                              2. Electricity Bill
                            </div>
                            <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                              Sub-meter #{invoice.tenant?.unitNumber ? `E-${invoice.tenant.unitNumber}` : 'METER'}
                            </div>
                          </div>
                        </div>
                        <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                          ₹{powerAmount.toLocaleString('en-IN')}.00
                        </div>
                      </div>

                      {/* Detailed Meter Calculation Box */}
                      <div
                        style={{
                          backgroundColor: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: '10px',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          ELECTRICITY CONSUMPTION
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px', fontSize: '11.5px' }}>
                          <div>
                            <div style={{ color: '#64748B', fontSize: '10.5px' }}>Previous meter reading</div>
                            <div className="tabular-nums" style={{ fontWeight: 800, color: '#0F172A', fontSize: '12.5px' }}>
                              {prevReading.toLocaleString('en-IN')} kWh
                            </div>
                          </div>
                          <div>
                            <div style={{ color: '#64748B', fontSize: '10.5px' }}>Current meter reading</div>
                            <div className="tabular-nums" style={{ fontWeight: 800, color: '#0F172A', fontSize: '12.5px' }}>
                              {currReading.toLocaleString('en-IN')} kWh
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', borderTop: '1px dashed #CBD5E1', paddingTop: '6px', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ color: '#64748B' }}>Units consumed:</span>
                          <span className="tabular-nums" style={{ fontWeight: 700, color: '#0F172A' }}>
                            {currReading.toLocaleString('en-IN')} − {prevReading.toLocaleString('en-IN')} = <span style={{ color: 'var(--color-interactive)' }}>{powerUnits.toLocaleString('en-IN')} units</span>
                          </span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', gap: '8px' }}>
                          <span style={{ color: '#64748B' }}>Electricity rate:</span>
                          <span className="tabular-nums" style={{ fontWeight: 700, color: '#0F172A' }}>
                            ₹{powerRate % 1 === 0 ? powerRate.toFixed(0) : powerRate.toFixed(2)} per unit
                          </span>
                        </div>

                        <div
                          style={{
                            backgroundColor: '#EFF6FF',
                            border: '1px solid #DBEAFE',
                            borderRadius: '7px',
                            padding: '7px 9px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '11.5px',
                            marginTop: '2px',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ color: '#1E40AF', fontWeight: 700 }}>Electricity charge calculation:</span>
                          <span className="tabular-nums" style={{ fontWeight: 800, color: '#1E40AF' }}>
                            {powerUnits.toLocaleString('en-IN')} units × ₹{powerRate % 1 === 0 ? powerRate.toFixed(0) : powerRate.toFixed(2)} = ₹{powerAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Line Item 3: Previous Due / Advance */}
                  {pastArrears !== 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                        <IconTile
                          name="pendingAction"
                          tone={pastArrears > 0 ? 'danger' : 'success'}
                          boxSize={32}
                          iconSize={16}
                          radius={9}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13.5px', fontWeight: 800, color: pastArrears > 0 ? '#DC2626' : '#16A34A' }}>
                            {hasElectricity ? '3. ' : '2. '}
                            {pastArrears > 0 ? 'Previous Due' : 'Previous Advance'}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                            {pastArrears > 0 ? 'Added to bill (past balance carry-forward)' : 'Advance credit adjusted in this bill'}
                          </div>
                        </div>
                      </div>
                      <div className="tabular-nums" style={{ fontSize: '14px', fontWeight: 800, color: pastArrears > 0 ? '#DC2626' : '#16A34A', whiteSpace: 'nowrap' }}>
                        {pastArrears > 0 ? `+₹${pastArrears.toLocaleString('en-IN')}.00` : `-₹${Math.abs(pastArrears).toLocaleString('en-IN')}.00`}
                      </div>
                    </div>
                  )}

                  {/* 4. Dark Slate Summary Box (#0F172A) */}
                  <div
                    style={{
                      backgroundColor: '#0F172A',
                      borderRadius: '12px',
                      padding: '15px 16px',
                      color: '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: '#CBD5E1' }}>
                      <span>Room Rent</span>
                      <span className="tabular-nums" style={{ fontWeight: 700, color: '#FFFFFF' }}>
                        ₹{baseRent.toLocaleString('en-IN')}.00
                      </span>
                    </div>

                    {hasElectricity && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: '#CBD5E1' }}>
                        <span>Electricity Bill</span>
                        <span className="tabular-nums" style={{ fontWeight: 700, color: '#FFFFFF' }}>
                          +₹{powerAmount.toLocaleString('en-IN')}.00
                        </span>
                      </div>
                    )}

                    {pastArrears !== 0 && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: '#FFFFFF', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                          <span style={{ fontWeight: 700 }}>Current Charges Subtotal</span>
                          <span className="tabular-nums" style={{ fontWeight: 700 }}>
                            ₹{currentSubtotal.toLocaleString('en-IN')}.00
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px' }}>
                          <span style={{ color: pastArrears > 0 ? '#FCA5A5' : '#86EFAC' }}>
                            {pastArrears > 0 ? 'Previous Due' : 'Previous Advance'}
                          </span>
                          <span className="tabular-nums" style={{ fontWeight: 700, color: pastArrears > 0 ? '#FCA5A5' : '#4ADE80' }}>
                            {pastArrears > 0 ? `+₹${pastArrears.toLocaleString('en-IN')}.00` : `-₹${Math.abs(pastArrears).toLocaleString('en-IN')}.00`}
                          </span>
                        </div>
                      </>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '10px',
                        marginTop: '2px',
                        borderTop: '1px solid rgba(255,255,255,0.14)',
                      }}
                    >
                      <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#FFFFFF' }}>
                        Net Payable
                      </span>
                      <span className="tabular-nums" style={{ fontSize: '21px', fontWeight: 900, color: '#4ADE80' }}>
                        ₹{totalPayable.toLocaleString('en-IN')}
                      </span>
                    </div>

                    {amountReceived > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#94A3B8' }}>
                          <span>Amount Received</span>
                          <span className="tabular-nums" style={{ fontWeight: 700, color: '#4ADE80' }}>
                            -₹{amountReceived.toLocaleString('en-IN')}.00
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', fontWeight: 700 }}>
                          <span style={{ color: '#FFFFFF' }}>
                            {advAmt > 0 ? 'Advance Balance' : 'Remaining Balance'}
                          </span>
                          <span className="tabular-nums" style={{ color: '#4ADE80' }}>
                            {advAmt > 0
                              ? `₹${advAmt.toLocaleString('en-IN')}.00 Adv`
                              : isPaidInvoice
                                ? '₹0.00'
                                : `₹${dueAmt.toLocaleString('en-IN')}.00`}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 5. Footer Verification Stamp or UPI Payment Box */}
                  {isPaidInvoice ? (
                    <div
                      style={{
                        backgroundColor: '#F0FDF4',
                        border: '1px solid #BBF7D0',
                        borderRadius: '10px',
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        gap: '3px',
                        fontSize: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#166534', fontWeight: 800, fontSize: '13px' }}>
                        <AppIcon name="paid" size={16} color="#16A34A" />
                        <span>Payment Received &amp; Fully Settled</span>
                      </div>
                      <div style={{ color: '#475569', fontSize: '11.5px', fontWeight: 500 }}>
                        Received ₹{amountReceived.toLocaleString('en-IN')}.00{invoice.paymentDate ? ` on ${invoice.paymentDate}` : ''}{invoice.paymentMethod ? ` via ${invoice.paymentMethod}` : ''}
                      </div>
                      {invoice.receiptNumber && (
                        <div style={{ color: '#475569', fontSize: '11px', marginTop: '1px' }}>
                          Official Payment Receipt: <strong style={{ color: '#0F172A' }}>{invoice.receiptNumber}</strong>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: '#EFF6FF',
                        border: '1px solid #DBEAFE',
                        borderRadius: '10px',
                        padding: '12px 14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 800, color: '#0F172A' }}>
                          Pay via UPI (GPay / PhonePe / Paytm)
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--color-interactive)', fontWeight: 700, marginTop: '2px' }}>
                          {invoice.landlordVpa || 'shreeresidency@okhdfcbank'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyVpa}
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #BFDBFE',
                          borderRadius: '8px',
                          padding: '6px 10px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: 'var(--color-interactive)',
                          cursor: 'pointer',
                        }}
                      >
                        {copiedVpa ? <AppIcon name="check" size={13} color="#16A34A" /> : <Copy size={13} />}
                        <span>{copiedVpa ? 'Copied' : 'Copy UPI'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => window.print()}
                    style={{ height: '44px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <AppIcon name="download" size={15} />
                    <span>Download PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    style={{
                      height: '44px',
                      borderRadius: '8px',
                      backgroundColor: '#064E3B',
                      color: '#FFFFFF',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '13px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <AppIcon name="send" size={15} color="#FFFFFF" />
                    <span>Share WhatsApp</span>
                  </button>
                </div>

                {isPaidInvoice ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (invoice.receiptNumber) {
                        navigate(`/payments/success?receiptNumber=${encodeURIComponent(invoice.receiptNumber)}`);
                      } else {
                        navigate(`/payments/success?invoiceNumber=${encodeURIComponent(invoice.invoiceNumber)}`);
                      }
                    }}
                    style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '10px',
                      backgroundColor: '#166534',
                      color: '#FFFFFF',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      marginTop: '2px',
                    }}
                  >
                    <AppIcon name="paid" size={17} color="#FFFFFF" />
                    <span>
                      {invoice.receiptNumber
                        ? `View Official Payment Receipt (${invoice.receiptNumber})`
                        : 'View Official Payment Receipt'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(`/payments/record?invoiceNumber=${encodeURIComponent(invoice.invoiceNumber)}`)}
                    style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--color-primary)',
                      color: '#FFFFFF',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      marginTop: '2px',
                    }}
                  >
                    <AppIcon name="paymentWallet" size={16} color="#FFFFFF" />
                    <span>Record Payment Received</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
