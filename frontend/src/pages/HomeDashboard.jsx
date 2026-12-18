import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppIcon } from '../components/AppIcons';
import VasatiqLogo, { VasatiqLoadingState } from '../components/VasatiqLogo';
import BottomNav from '../components/BottomNav';
import PropertyHeader from '../components/dashboard/PropertyHeader';
import PropertyHealthGrid from '../components/dashboard/PropertyHealthGrid';
import ActionCenter from '../components/dashboard/ActionCenter';
import RoomStatusOverview from '../components/dashboard/RoomStatusOverview';
import RecentFinancialActivity from '../components/dashboard/RecentFinancialActivity';
import { usePropertySetup } from '../context/PropertySetupContext';
import { propertyAPI, billingAPI } from '../services/api';
import { formatBillingPeriodLabel } from '../utils/dateUtils';

export default function HomeDashboard() {
  const navigate = useNavigate();
  const { propertyName: contextPropName, owner } = usePropertySetup();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fallbackMonthLabel] = useState(() =>
    new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  );

  // Primary data states from real backend APIs
  const [dashboardStats, setDashboardStats] = useState(null);
  const [billsDashboard, setBillsDashboard] = useState(null);
  const [roomsInventory, setRoomsInventory] = useState([]);

  // Fetch all dashboard data in parallel from real backend endpoints
  const loadDashboardData = useCallback(async () => {
    try {
      const [statsRes, billsRes, roomsRes] = await Promise.allSettled([
        propertyAPI.getDashboardStats(),
        billingAPI.getBillsDashboard(),
        propertyAPI.getRoomsInventory(),
      ]);

      const stats = statsRes.status === 'fulfilled' ? statsRes.value : null;
      const bills = billsRes.status === 'fulfilled' ? billsRes.value : null;
      const rooms = roomsRes.status === 'fulfilled' ? roomsRes.value : [];

      if (!stats && !bills) {
        throw new Error('Unable to connect to server. Please check your connection.');
      }

      // If user has no property set up, redirect to property setup
      if (stats?.hasProperty === false && !stats?.propertyName) {
        navigate('/setup/property');
        return;
      }

      setDashboardStats(stats);
      setBillsDashboard(bills);
      setRoomsInventory(Array.isArray(rooms) ? rooms : []);
      setError(null);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      if (err.status === 401) {
        navigate('/login');
        return;
      }
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  // Unified property metadata
  const propertyName =
    dashboardStats?.propertyName ||
    billsDashboard?.propertyName ||
    contextPropName ||
    'My Property';

  const propertyAddress =
    dashboardStats?.address ||
    billsDashboard?.address ||
    '';

  const ownerName =
    dashboardStats?.ownerName ||
    owner?.fullName ||
    'Property Owner';

  const ownerInitial = ownerName ? ownerName.trim().charAt(0).toUpperCase() : 'O';

  // Active billing month derived from active schedule or current calendar month
  const currentBillingMonth = useMemo(() => {
    if (billsDashboard?.upcomingBill?.cycleMonthLabel) {
      return billsDashboard.upcomingBill.cycleMonthLabel;
    }
    return fallbackMonthLabel;
  }, [billsDashboard, fallbackMonthLabel]);

  // Real Property Health KPIs (Section B)
  const financials = useMemo(() => {
    const collected = Number(
      billsDashboard?.financials?.collected ??
      dashboardStats?.collectedAmount ??
      0
    );

    const outstanding = Number(
      billsDashboard?.financials?.outstanding ??
      dashboardStats?.outstandingAmount ??
      0
    );

    const overdue = Number(dashboardStats?.overdueAmount ?? 0);
    const pendingDuesCount = Number(dashboardStats?.pendingDuesCount ?? 0);

    const totalUnits = Number(
      dashboardStats?.totalUnits ??
      roomsInventory.length
    );

    const occupiedCount = Number(
      dashboardStats?.occupiedCount ??
      roomsInventory.filter((r) => r.status === 'OCCUPIED').length
    );

    const vacantCount = Number(
      dashboardStats?.vacantCount ??
      Math.max(0, totalUnits - occupiedCount)
    );

    const occupancyPercent =
      totalUnits > 0 ? Math.round((occupiedCount / totalUnits) * 100) : 0;

    const collectionRate = Number(
      billsDashboard?.collectionRate ??
      (outstanding === 0 && collected > 0 ? 100 : 0)
    );

    return {
      collected,
      outstanding,
      overdue,
      pendingDuesCount,
      totalUnits,
      occupiedCount,
      vacantCount,
      occupancyPercent,
      collectionRate,
    };
  }, [dashboardStats, billsDashboard, roomsInventory]);

  // Section C: Action Center — Strictly pending tasks requiring owner attention
  const actionItems = useMemo(() => {
    const items = [];
    const seenReadingRooms = new Set();

    // 1. Overdue & Pending Rent Payments
    const actionableBills = billsDashboard?.actionableBills || [];
    const actionableDues = dashboardStats?.actionableDues || [];
    const allPendingBills = actionableBills.length > 0 ? actionableBills : actionableDues;

    allPendingBills.forEach((bill, idx) => {
      const amount = Number(bill.outstandingAmount ?? bill.totalPayable ?? bill.amount ?? 0);
      const statusUpper = String(bill.status || '').toUpperCase();
      if (amount > 0 && statusUpper !== 'PAID' && statusUpper !== 'SETTLED') {
        const isOverdue =
          statusUpper === 'OVERDUE' ||
          String(bill.dueBadge || '').toUpperCase().includes('OVERDUE');

        items.push({
          id: `pay_${bill.id || bill.billId || idx}`,
          priority: isOverdue ? 1 : 2,
          type: 'PAYMENT_DUE',
          roomNumber: bill.roomNumber || '—',
          tenantName: bill.tenantName || 'Tenant',
          reason: isOverdue
            ? 'Rent & electricity payment overdue'
            : 'Monthly rent & electricity payment pending',
          billingMonth: formatBillingPeriodLabel(bill.billingPeriod, bill.billingMonth) || currentBillingMonth,
          amount,
          isOverdue,
          dueDate: bill.dueDate || 'Due Today',
          mobile: bill.mobile || '',
          actionLabel: 'Collect Payment',
          actionRoute: bill.invoiceNumber
            ? `/payments/record?invoiceNumber=${encodeURIComponent(bill.invoiceNumber)}`
            : '/payments/record',
        });
      }
    });

    // 2. Electricity Readings Pending & Bills Awaiting Generation
    const timelines = billsDashboard?.roomTimelines || billsDashboard?.rooms || [];
    timelines.forEach((room) => {
      const cards = room.timeline || room.cards || [];
      const roomNum = String(room.roomNumber || '');
      const tName = room.tenantName || room.tenant?.fullName || 'Tenant';

      const readingCard = cards.find((c) => c.cardState === 'READING_REQUIRED');
      if (readingCard) {
        seenReadingRooms.add(roomNum);
        const lastUnitText =
          readingCard.lastReading != null ? ` (last: ${readingCard.lastReading} kWh)` : '';
        items.push({
          id: `meter_${room.roomId || roomNum}`,
          priority: 3,
          type: 'METER_READING',
          roomNumber: roomNum,
          tenantName: tName,
          reason: `Electricity reading pending${lastUnitText}`,
          billingMonth: readingCard.monthLabel || currentBillingMonth,
          tenantId: readingCard.tenantId || room.tenant?.id || room.tenantId,
          actionLabel: 'Enter Meter Reading',
          actionRoute: (readingCard.tenantId || room.tenant?.id || room.tenantId)
            ? `/bills/create?tenantId=${encodeURIComponent(readingCard.tenantId || room.tenant?.id || room.tenantId)}`
            : '/bills/create',
        });
      }

      const openBillCard = cards.find((c) => c.cardState === 'OPEN_BILLING');
      if (openBillCard) {
        items.push({
          id: `bill_${room.roomId || roomNum}`,
          priority: 4,
          type: 'BILL_READY',
          roomNumber: roomNum,
          tenantName: tName,
          reason: 'Monthly bill awaiting generation',
          billingMonth: formatBillingPeriodLabel(
            openBillCard.billingPeriod || openBillCard.monthLabel,
            openBillCard.billingMonth
          ) || currentBillingMonth,
          amount: Number(openBillCard.amount || room.monthlyRent || 0),
          tenantId: openBillCard.tenantId || room.tenant?.id || room.tenantId,
          actionLabel: 'Generate Bill',
          actionRoute: (openBillCard.tenantId || room.tenant?.id || room.tenantId)
            ? `/bills/create?tenantId=${encodeURIComponent(openBillCard.tenantId || room.tenant?.id || room.tenantId)}`
            : '/bills/create',
        });
      }
    });

    // Fallback meter attention only if occupied and not already covered
    if (
      dashboardStats?.meterAttention &&
      !seenReadingRooms.has(String(dashboardStats.meterAttention.roomNumber || ''))
    ) {
      const mRoomNum = String(dashboardStats.meterAttention.roomNumber || '');
      const invRoom = roomsInventory.find((r) => String(r.roomNumber) === mRoomNum);
      if (!invRoom || invRoom.status !== 'VACANT') {
        items.push({
          id: `meter_stat_${mRoomNum}`,
          priority: 3,
          type: 'METER_READING',
          roomNumber: mRoomNum,
          tenantName: dashboardStats.meterAttention.tenantName || 'Tenant',
          reason: 'Submeter reading pending for billing',
          billingMonth: currentBillingMonth,
          actionLabel: 'Enter Meter Reading',
          actionRoute: dashboardStats.meterAttention.tenantId
            ? `/bills/create?tenantId=${encodeURIComponent(dashboardStats.meterAttention.tenantId)}`
            : '/bills/create',
        });
      }
    }

    // 3. Vacant Rooms requiring tenant onboarding
    const vacantList = roomsInventory.filter((r) => r.status === 'VACANT');
    vacantList.forEach((r) => {
      items.push({
        id: `vacant_${r.roomId || r.roomNumber}`,
        priority: 5,
        type: 'VACANT_ROOM',
        roomNumber: r.roomNumber,
        tenantName: 'Vacant Unit',
        reason: `Room unoccupied • Target ₹${Number(r.monthlyRent || 0).toLocaleString('en-IN')}/mo`,
        billingMonth: 'Ready Now',
        actionLabel: 'Onboard Tenant',
        actionRoute: `/tenants/new?room=${encodeURIComponent(r.roomNumber)}`,
      });
    });

    return items.sort((a, b) => a.priority - b.priority);
  }, [billsDashboard, dashboardStats, roomsInventory, currentBillingMonth]);

  // Section D: Compact Room Status Overview
  const unifiedRooms = useMemo(() => {
    const timelines = billsDashboard?.roomTimelines || billsDashboard?.rooms || [];
    const sourceList = roomsInventory.length > 0 ? roomsInventory : timelines;

    return sourceList.map((room) => {
      const roomNum = String(room.roomNumber || '');
      const timelineMatch = timelines.find((t) => String(t.roomNumber) === roomNum);
      const inventoryMatch = roomsInventory.find((r) => String(r.roomNumber) === roomNum);

      const cards = timelineMatch?.timeline || timelineMatch?.cards || [];
      const isVacant =
        room.status === 'VACANT' ||
        timelineMatch?.status === 'VACANT' ||
        inventoryMatch?.status === 'VACANT';

      const tenantName = isVacant
        ? 'Vacant Unit'
        : room.tenantName ||
          timelineMatch?.tenantName ||
          timelineMatch?.tenant?.fullName ||
          inventoryMatch?.tenantName ||
          'Active Tenant';

      const hasPending = !isVacant && cards.find((c) => c.cardState === 'PENDING');
      const hasReadingReq = !isVacant && cards.find((c) => c.cardState === 'READING_REQUIRED');
      const hasOpenBill = !isVacant && cards.find((c) => c.cardState === 'OPEN_BILLING');
      const hasPaid = !isVacant && cards.find((c) => c.cardState === 'PAID');

      let paymentBadge = { label: 'Active', bg: '#EFF6FF', color: '#1D4ED8' };
      if (isVacant) {
        paymentBadge = { label: 'Vacant', bg: '#F1F5F9', color: '#64748B' };
      } else if (hasPending) {
        const dueAmt = Number(hasPending.totalPayable || hasPending.amount || 0);
        paymentBadge = {
          label: dueAmt > 0 ? `Due ₹${dueAmt.toLocaleString('en-IN')}` : 'Payment Due',
          bg: '#FEE2E2',
          color: '#DC2626',
        };
      } else if (hasReadingReq) {
        paymentBadge = { label: 'Reading Needed', bg: '#FEF3C7', color: '#B45309' };
      } else if (hasOpenBill) {
        paymentBadge = { label: 'Bill Ready', bg: '#FFEDD5', color: '#C2410C' };
      } else if (hasPaid) {
        paymentBadge = { label: 'Paid', bg: '#DCFCE7', color: '#166534' };
      }

      const monthlyRent = Number(
        room.monthlyRent || timelineMatch?.monthlyRent || inventoryMatch?.monthlyRent || 0
      );
      const subMeterReading = room.currentReading ?? inventoryMatch?.currentReading ?? null;

      return {
        roomId: room.roomId || room.id || roomNum,
        roomNumber: roomNum,
        tenantName,
        isVacant,
        monthlyRent,
        subMeterReading,
        readingNeeded: Boolean(hasReadingReq),
        paymentBadge,
      };
    });
  }, [billsDashboard, roomsInventory]);

  // Section E: Recent Financial Activity (Strictly latest 5 relevant transactions, no historical flood)
  const recentTransactions = useMemo(() => {
    const sReceipts = dashboardStats?.recentReceipts || [];
    const bReceipts = billsDashboard?.recentReceipts || [];
    const source = sReceipts.length > 0 ? sReceipts : bReceipts;

    const normalized = source.map((r, idx) => {
      const rcptNum = String(r.receiptNumber || '');
      const payMethod = String(r.paymentMethod || r.method || 'Verified Payment');
      const isHist =
        rcptNum.startsWith('REC-HIST-') ||
        payMethod.toLowerCase().includes('diary') ||
        payMethod.toLowerCase().includes('historical');

      return {
        id: rcptNum ? `${rcptNum}_${idx}` : `rcpt_${idx}`,
        receiptNumber: rcptNum,
        tenantId: r.tenantId || null,
        tenantName: r.tenantName || 'Tenant',
        roomNumber: r.roomNumber || '',
        amount: Number(r.amount || 0),
        date: r.paymentDate || r.date || 'Recent',
        method: payMethod,
        status: r.status || 'PAID',
        isHistoricalImport: isHist,
      };
    });

    const liveTransactions = normalized.filter((t) => !t.isHistoricalImport);
    if (liveTransactions.length > 0) {
      return liveTransactions.slice(0, 5);
    }

    // If only historical backfill payments exist, show at most 1 latest entry per tenant (max 5 total)
    const seenTenants = new Set();
    const dedupedHistorical = [];
    for (const txn of normalized) {
      const key = txn.tenantId ? String(txn.tenantId) : `${txn.tenantName}_${txn.roomNumber}`;
      if (!seenTenants.has(key)) {
        seenTenants.add(key);
        dedupedHistorical.push(txn);
      }
      if (dedupedHistorical.length >= 5) break;
    }
    return dedupedHistorical;
  }, [billsDashboard, dashboardStats]);

  // Loading state
  if (loading) {
    return (
      <div className="app-viewport">
        <div className="app-shell" style={{ maxWidth: '520px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <header
            style={{
              height: '64px',
              padding: '0 16px',
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <VasatiqLogo size={36} variant="dark" rounded="10px" />
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 800, color: '#172D52' }}>
                Vasatiq
              </span>
            </div>
          </header>
          <VasatiqLoadingState message="Loading property command center..." />
          <BottomNav />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="app-viewport">
        <div className="app-shell" style={{ maxWidth: '520px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <header
            style={{
              height: '64px',
              padding: '0 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: '#FFFFFF',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <VasatiqLogo size={32} variant="dark" rounded="9px" />
            <span style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 800, color: '#172D52' }}>
              Vasatiq
            </span>
          </header>
          <div
            className="app-content"
            style={{
              padding: '40px 16px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              flex: 1,
              textAlign: 'center',
            }}
          >
            <AppIcon name="outstanding" size={32} color="#DC2626" />
            <div style={{ fontSize: '15.5px', fontWeight: 800, color: 'var(--color-text-main)' }}>{error}</div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                void loadDashboardData();
              }}
              style={{
                backgroundColor: 'var(--color-interactive)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AppIcon name="refresh" size={16} color="#FFFFFF" />
              <span>Retry</span>
            </button>
          </div>
          <BottomNav />
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Section A — Preserved Header & Context Strip */}
        <PropertyHeader
          propertyName={propertyName}
          propertyAddress={propertyAddress}
          billingMonth={currentBillingMonth}
          ownerName={ownerName}
          ownerInitial={ownerInitial}
          actionItems={actionItems}
          onSwitchProperty={() => navigate('/properties/select')}
          onOpenSettings={() => navigate('/more')}
          onNavigate={navigate}
        />

        {/* Command Center Body */}
        <main className="app-content" style={{ padding: '14px 16px 28px 16px', gap: '18px', flex: 1 }}>
          {/* Section B — Property Health Overview */}
          <PropertyHealthGrid financials={financials} onNavigate={navigate} />

          {/* Responsive Sections Grid (Mobile: Action -> Rooms -> Activity | Desktop: Balanced 2-Column) */}
          <div className="dashboard-sections-grid">
            <div className="dash-area-action">
              <ActionCenter actionItems={actionItems} onNavigate={navigate} />
            </div>

            <div className="dash-area-rooms">
              <RoomStatusOverview rooms={unifiedRooms} onNavigate={navigate} />
            </div>

            <div className="dash-area-activity">
              <RecentFinancialActivity transactions={recentTransactions} onNavigate={navigate} />
            </div>
          </div>
        </main>

        {/* Bottom Navigation */}
        <BottomNav />
      </div>
    </div>
  );
}
