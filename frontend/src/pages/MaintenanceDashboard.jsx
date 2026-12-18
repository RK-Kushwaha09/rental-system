import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppIcon, IconTile } from '../components/AppIcons';
import BottomNav from '../components/BottomNav';
import PropertyHeader from '../components/dashboard/PropertyHeader';
import { VasatiqLoadingState } from '../components/VasatiqLogo';
import { propertyAPI, propertyFinancialsAPI } from '../services/api';
import { usePropertySetup } from '../context/PropertySetupContext';
import './maintenance.css';

const MAINTENANCE_CATEGORIES = ['Painting', 'Plumbing', 'Electrical', 'Door / Lock', 'Appliance', 'Cleaning', 'Other'];
const EXPENSE_CATEGORIES = ['Property tax', 'Insurance', 'Utilities', 'Staff', 'Cleaning', 'Security', 'Other'];
const CAUSES = [
  { value: 'TENANT', label: 'Tenant-caused' },
  { value: 'NORMAL', label: 'Normal maintenance' },
  { value: 'OTHER', label: 'Other / unknown' },
];

const toISODate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const todayISO = () => toISODate(new Date());
const INITIAL_TODAY = todayISO();
const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const readableDate = (value) => {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

function getRange(period, customFrom, customTo) {
  const end = new Date();
  const to = toISODate(end);
  if (period === 'custom') return { from: customFrom, to: customTo };
  if (period === 'ytd') return { from: `${end.getFullYear()}-01-01`, to };
  const months = Number(period);
  const start = new Date(end.getFullYear(), end.getMonth() - months + 1, 1);
  return { from: toISODate(start), to };
}

function initialForm(tab, record = null) {
  if (record) {
    return {
      roomId: record.roomId ? String(record.roomId) : '',
      date: tab === 'maintenance' ? record.maintenanceDate : record.expenseDate,
      category: record.category || '',
      cause: record.cause || 'NORMAL',
      description: record.description || '',
      amount: record.amount ?? '',
      paymentStatus: record.paymentStatus || 'UNPAID',
      paidDate: record.paidDate || '',
    };
  }
  return {
    roomId: '',
    date: todayISO(),
    category: '',
    cause: 'NORMAL',
    description: '',
    amount: '',
    paymentStatus: 'UNPAID',
    paidDate: '',
  };
}

function MetricCard({ label, value, subText, subColor, iconName, tone = 'neutral' }) {
  return (
    <div className="mf-kpi-card">
      <div className="mf-kpi-top">
        <span className="mf-kpi-label">{label}</span>
        <IconTile name={iconName} tone={tone} boxSize={30} iconSize={16} radius={9} />
      </div>
      <div className="tabular-nums mf-kpi-value">{money(value)}</div>
      <div className="mf-kpi-sub" style={{ color: subColor }}>{subText}</div>
    </div>
  );
}

function CashFlowChart({ rows, selectedMonth, onSelectMonth }) {
  const leftPad = 42;
  const width = Math.max(480, leftPad + rows.length * 42);
  const height = 216;
  const chartTop = 14;
  const chartBottom = 182;
  const chartHeight = chartBottom - chartTop;
  const maxValue = Math.max(1, ...rows.map((row) => Math.max(
    Number(row.income) || 0,
    Number(row.totalExpenses) || 0
  )));
  const groupWidth = (width - leftPad) / Math.max(rows.length, 1);

  const formatAxis = (val) => {
    if (val <= 0) return '₹0';
    if (val >= 100000) return `₹${(val / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
    return `₹${Math.round(val)}`;
  };

  if (!rows.length) {
    return (
      <div style={{ padding: '36px 12px', textAlign: 'center', color: '#94A3B8', fontSize: '12px' }}>
        No financial activity for this period.
      </div>
    );
  }

  return (
    <div className="mf-chart-scroll">
      <svg className="mf-cash-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly collections and expenses">
        {[0, 0.5, 1].map((fraction) => {
          const y = chartBottom - chartHeight * fraction;
          const labelVal = maxValue * fraction;
          return (
            <g key={fraction}>
              <line x1={leftPad} x2={width} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 4" />
              <text x={leftPad - 6} y={y + 3.5} textAnchor="end" fill="#94A3B8" fontSize="9.5" fontWeight="600">
                {formatAxis(labelVal)}
              </text>
            </g>
          );
        })}
        {rows.map((row, index) => {
          const center = leftPad + groupWidth * index + groupWidth / 2;
          const incomeHeight = (Number(row.income) || 0) / maxValue * chartHeight;
          const expenseHeight = (Number(row.totalExpenses) || 0) / maxValue * chartHeight;
          const monthLabel = new Date(`${row.month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });
          const isSelected = selectedMonth === row.month;
          const colX = leftPad + groupWidth * index + 2;
          const colW = Math.max(groupWidth - 4, 24);
          return (
            <g
              key={row.month}
              style={{ cursor: 'pointer', outline: 'none' }}
              onClick={() => onSelectMonth?.(row.month)}
              role="button"
              tabIndex={0}
              aria-label={`Select ${monthLabel}`}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectMonth?.(row.month);
                }
              }}
            >
              <rect
                x={center - 11}
                y={chartBottom - incomeHeight}
                width="10"
                height={Math.max(incomeHeight, 2)}
                rx="3"
                fill="#2563EB"
                opacity={isSelected ? 1 : 0.62}
              >
                <title>{monthLabel} collections: {money(row.income)}</title>
              </rect>
              <rect
                x={center + 1}
                y={chartBottom - expenseHeight}
                width="10"
                height={Math.max(expenseHeight, 2)}
                rx="3"
                fill="#F59E0B"
                opacity={isSelected ? 1 : 0.62}
              >
                <title>{monthLabel} paid expenses: {money(row.totalExpenses)}</title>
              </rect>
              <text
                x={center}
                y="202"
                textAnchor="middle"
                fill={isSelected ? '#2563EB' : '#64748B'}
                fontSize="10.5"
                fontWeight={isSelected ? '800' : '600'}
              >
                {monthLabel}
              </text>
              <rect x={colX} y={0} width={colW} height={height} fill="transparent" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function MaintenanceDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSelectedPropertyId: setGlobalPropertyId } = usePropertySetup();
  const activeTab = location.pathname.endsWith('/expenses') ? 'expenses' : 'maintenance';
  const [property, setProperty] = useState(null);
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [period, setPeriod] = useState('12');
  const [customFrom, setCustomFrom] = useState(`${INITIAL_TODAY.slice(0, 4)}-01-01`);
  const [customTo, setCustomTo] = useState(INITIAL_TODAY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm('maintenance'));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [selectedCashMonth, setSelectedCashMonth] = useState(INITIAL_TODAY.slice(0, 7));

  const dateRange = useMemo(
    () => getRange(period, customFrom, customTo),
    [period, customFrom, customTo]
  );

  const loadData = useCallback(async () => {
    try {
      const [propertyList, currentProperty] = await Promise.all([
        propertyAPI.getOwnedProperties(),
        propertyAPI.getProperty(),
      ]);
      const ownedProperties = Array.isArray(propertyList) ? propertyList : [];
      const preferredId = selectedPropertyId || currentProperty?.id || ownedProperties[0]?.id;
      const selectedProperty = ownedProperties.find(
        (item) => String(item.id) === String(preferredId)
      ) || currentProperty;
      if (!selectedProperty?.id) {
        throw new Error('No property is available for this account.');
      }

      const propertyId = selectedProperty.id;
      const [roomData, maintenanceData, expenseData, analyticsData] = await Promise.all([
        propertyAPI.getRoomsInventoryForProperty(propertyId),
        propertyFinancialsAPI.getMaintenanceRecords(propertyId),
        propertyFinancialsAPI.getExpenses(propertyId),
        propertyFinancialsAPI.getAnalytics(dateRange.from, dateRange.to, propertyId),
      ]);
      setError('');
      setProperties(ownedProperties);
      setSelectedPropertyId(String(propertyId));
      setGlobalPropertyId(propertyId);
      setProperty(selectedProperty);
      setRooms(Array.isArray(roomData) ? roomData : []);
      setMaintenanceRecords(Array.isArray(maintenanceData) ? maintenanceData : []);
      setExpenses(Array.isArray(expenseData) ? expenseData : []);
      setAnalytics(analyticsData);
    } catch (loadError) {
      if (loadError.status === 401) {
        navigate('/login');
        return;
      }
      setError(loadError.message || 'Unable to load property financial records.');
    } finally {
      setLoading(false);
    }
  }, [dateRange.from, dateRange.to, navigate, selectedPropertyId, setGlobalPropertyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rows = activeTab === 'maintenance' ? maintenanceRecords : expenses;
  const summary = analytics?.summary || {};
  const monthly = useMemo(() => analytics?.monthly || [], [analytics?.monthly]);
  const topRooms = analytics?.maintenanceByRoom || [];
  const currentMonthKey = INITIAL_TODAY.slice(0, 7);
  const activeCashMonth = useMemo(() => {
    if (!monthly.length) return null;
    return (
      monthly.find((row) => row.month === selectedCashMonth)
      || monthly.find((row) => row.month === currentMonthKey)
      || monthly[monthly.length - 1]
    );
  }, [monthly, selectedCashMonth, currentMonthKey]);

  const openNewForm = () => {
    setEditing(null);
    setForm(initialForm(activeTab));
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (record) => {
    setEditing(record);
    setForm(initialForm(activeTab, record));
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.category || !form.description.trim() || !form.date || Number(form.amount) <= 0) {
      setFormError('Complete the required fields and enter an amount greater than zero.');
      return;
    }
    if (activeTab === 'maintenance' && !form.roomId) {
      setFormError('Choose a room for this maintenance record.');
      return;
    }

    const payload = {
      ...(form.roomId ? { roomId: Number(form.roomId) } : {}),
      ...(activeTab === 'maintenance' ? { maintenanceDate: form.date, cause: form.cause } : { expenseDate: form.date }),
      category: form.category,
      description: form.description.trim(),
      amount: Number(form.amount),
      paymentStatus: form.paymentStatus,
      paidDate: form.paymentStatus === 'PAID' ? (form.paidDate || form.date) : null,
    };

    setSaving(true);
    try {
      if (activeTab === 'maintenance') {
        if (editing) {
          await propertyFinancialsAPI.updateMaintenanceRecord(editing.id, payload, selectedPropertyId);
        } else {
          await propertyFinancialsAPI.createMaintenanceRecord(payload, selectedPropertyId);
        }
      } else if (editing) {
        await propertyFinancialsAPI.updateExpense(editing.id, payload, selectedPropertyId);
      } else {
        await propertyFinancialsAPI.createExpense(payload, selectedPropertyId);
      }
      setFormOpen(false);
      setEditing(null);
      await loadData();
    } catch (saveError) {
      if (saveError.status === 401) {
        navigate('/login');
        return;
      }
      setFormError(saveError.message || 'Could not save this record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record) => {
    const label = activeTab === 'maintenance' ? 'maintenance record' : 'expense';
    if (!window.confirm(`Delete this ${label}? This cannot be undone.`)) return;
    setError('');
    try {
      if (activeTab === 'maintenance') {
        await propertyFinancialsAPI.deleteMaintenanceRecord(record.id, selectedPropertyId);
      } else {
        await propertyFinancialsAPI.deleteExpense(record.id, selectedPropertyId);
      }
      await loadData();
    } catch (deleteError) {
      setError(deleteError.message || `Could not delete the ${label}.`);
    }
  };

  const categories = activeTab === 'maintenance' ? MAINTENANCE_CATEGORIES : EXPENSE_CATEGORIES;
  const dateKey = activeTab === 'maintenance' ? 'maintenanceDate' : 'expenseDate';
  const netCashPositive = Number(summary.netCashAfterExpenses || 0) >= 0;

  return (
    <div className="app-viewport">
      <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PropertyHeader
          propertyName={property?.propertyName || 'My Property'}
          propertyAddress={property?.address}
          ownerName={property?.ownerName}
          showContextStrip={false}
          onSwitchProperty={() => navigate('/properties/select')}
          onOpenSettings={() => navigate('/more')}
          onNavigate={navigate}
        />

        <main className="app-content mf-content">
          {/* Header Row matching Vasatiq Bills / Tenants style */}
          <div className="mf-header-row">
            <div className="mf-header-title-wrap">
              <div className="mf-header-title-line">
                <h1>Maintenance</h1>
                <span className="mf-pill-badge">
                  {activeTab === 'maintenance' ? `${maintenanceRecords.length} Logs` : `${expenses.length} Expenses`}
                </span>
              </div>
              <p className="mf-header-subtitle">
                {property?.propertyName || 'Property'} • Room upkeep, repairs & cash flow
              </p>
            </div>

            <div className="mf-header-actions">
              {properties.length > 1 && (
                <label className="mf-select-pill">
                  <AppIcon name="property" size={14} color="#64748B" />
                  <select
                    value={selectedPropertyId}
                    onChange={(event) => {
                      setSelectedPropertyId(event.target.value);
                      setGlobalPropertyId(event.target.value);
                      setLoading(true);
                    }}
                    aria-label="Selected property"
                  >
                    {properties.map((item) => (
                      <option key={item.id} value={item.id}>{item.propertyName}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="mf-select-pill">
                <AppIcon name="calendar" size={14} color="#64748B" />
                <select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Analytics period">
                  <option value="3">Last 3 months</option>
                  <option value="6">Last 6 months</option>
                  <option value="12">Last 12 months</option>
                  <option value="ytd">Year to date</option>
                  <option value="custom">Custom</option>
                </select>
              </label>
              <button type="button" className="mf-add-btn" onClick={openNewForm}>
                <AppIcon name="add" size={15} color="#FFFFFF" />
                <span>Add {activeTab === 'maintenance' ? 'Job' : 'Expense'}</span>
              </button>
            </div>
          </div>

          {period === 'custom' && (
            <div className="mf-custom-range">
              <label>From <input type="date" value={customFrom} max={customTo} onChange={(event) => setCustomFrom(event.target.value)} /></label>
              <label>To <input type="date" value={customTo} min={customFrom} onChange={(event) => setCustomTo(event.target.value)} /></label>
            </div>
          )}

          {error && (
            <div className="mf-error-banner">
              <AppIcon name="overdue" size={17} color="#DC2626" />
              <span>{error}</span>
              <button type="button" onClick={() => { setError(''); setLoading(true); loadData(); }}>Retry</button>
            </div>
          )}

          {loading ? (
            <VasatiqLoadingState message="Loading maintenance & expense ledger..." />
          ) : (
            <>
              {/* Balanced 4 KPI Grid */}
              <section className="dashboard-kpi-grid" aria-label="Financial summary">
                <MetricCard
                  label="Cash Collected"
                  value={summary.collectedIncome}
                  subText="Rent received"
                  subColor="#2563EB"
                  iconName="collection"
                  tone="active"
                />
                <MetricCard
                  label="Maintenance"
                  value={summary.maintenancePaid}
                  subText={`${money(summary.maintenanceUnpaid)} unpaid`}
                  subColor={Number(summary.maintenanceUnpaid) > 0 ? '#D97706' : '#64748B'}
                  iconName="maintenance"
                  tone={Number(summary.maintenanceUnpaid) > 0 ? 'warning' : 'neutral'}
                />
                <MetricCard
                  label="Other Expenses"
                  value={summary.otherExpensesPaid}
                  subText={`${money(summary.otherExpensesUnpaid)} unpaid`}
                  subColor="#64748B"
                  iconName="expenses"
                  tone="neutral"
                />
                <MetricCard
                  label="Net Cash"
                  value={summary.netCashAfterExpenses}
                  subText="After paid costs"
                  subColor={netCashPositive ? '#16A34A' : '#DC2626'}
                  iconName="cashFlow"
                  tone={netCashPositive ? 'success' : 'danger'}
                />
              </section>

              {/* Balanced Analytics Section: Cash Flow + Highest Maintenance Rooms */}
              <div className="mf-analytics-grid">
                <section className="mf-card mf-cashflow-card">
                  <div className="mf-card-head">
                    <div>
                      <h2>Cash Flow</h2>
                      <p>{readableDate(dateRange.from)} – {readableDate(dateRange.to)}</p>
                    </div>
                    <span className="mf-pill-badge">Cash Basis</span>
                  </div>
                  <div className="mf-chart-legend">
                    <span><i className="mf-legend-blue" />Collected</span>
                    <span><i className="mf-legend-amber" />Paid expenses</span>
                  </div>
                  <CashFlowChart
                    rows={monthly}
                    selectedMonth={activeCashMonth?.month}
                    onSelectMonth={setSelectedCashMonth}
                  />
                  {activeCashMonth ? (
                    <div className="mf-month-strip">
                      <span className="mf-month-strip-label">
                        {new Date(`${activeCashMonth.month}-01T00:00:00`).toLocaleDateString('en-IN', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <div className="mf-month-strip-values">
                        <div className="mf-month-val-row">
                          <span className="mf-month-val-key">
                            <i className="mf-legend-blue" />
                            Collected
                          </span>
                          <strong className="tabular-nums" style={{ color: '#2563EB' }}>{money(activeCashMonth.income)}</strong>
                        </div>
                        <div className="mf-month-val-row">
                          <span className="mf-month-val-key">
                            <i className="mf-legend-amber" />
                            Maintenance
                          </span>
                          <strong className="tabular-nums" style={{ color: '#D97706' }}>{money(activeCashMonth.maintenance)}</strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mf-footnote">Recorded tenant payments minus paid maintenance and property expenses.</p>
                  )}
                </section>

                {topRooms.length > 0 && (
                  <section className="mf-card">
                    <div className="mf-card-head">
                      <div>
                        <h2>Highest Cost Rooms</h2>
                        <p>Rooms ranked by upkeep spend</p>
                      </div>
                      <span className="mf-pill-badge">{topRooms.length} {topRooms.length === 1 ? 'Room' : 'Rooms'}</span>
                    </div>
                    <div className="mf-room-rank-list">
                      {topRooms.map((room, index) => {
                        const max = Number(topRooms[0]?.total) || 1;
                        const tenantPercent = Math.round((Number(room.tenantCaused || 0) / (Number(room.total) || 1)) * 100);
                        return (
                          <div key={room.roomNumber}>
                            <div className="mf-room-rank-head">
                              <span className="mf-room-rank-name">
                                <span className="mf-room-rank-badge">{index + 1}</span>
                                Room {room.roomNumber}
                              </span>
                              <span className="tabular-nums mf-room-rank-amount">{money(room.total)}</span>
                            </div>
                            <div className="mf-rank-track">
                              <span style={{ width: `${Math.max(5, (Number(room.total) / max) * 100)}%` }} />
                            </div>
                            <div className="mf-room-rank-meta">
                              <span>{room.jobs} {room.jobs === 1 ? 'job' : 'jobs'}</span>
                              <span>{tenantPercent}% tenant-caused · {money(room.normal)} normal</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>

              {/* Segmented Cost Tabs + Clean Records List */}
              <section className="mf-records-section">
                <div className="mf-records-toolbar">
                  <div className="mf-seg-tabs" role="tablist" aria-label="Property costs">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'maintenance'}
                      className={`mf-seg-tab ${activeTab === 'maintenance' ? 'active' : ''}`}
                      onClick={() => navigate('/maintenance')}
                    >
                      <AppIcon
                        name="maintenance"
                        size={14}
                        color={activeTab === 'maintenance' ? '#172D52' : '#64748B'}
                      />
                      <span>Maintenance</span>
                      <span className="tabular-nums mf-seg-count">{maintenanceRecords.length}</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'expenses'}
                      className={`mf-seg-tab ${activeTab === 'expenses' ? 'active' : ''}`}
                      onClick={() => navigate('/maintenance/expenses')}
                    >
                      <AppIcon
                        name="expenses"
                        size={14}
                        color={activeTab === 'expenses' ? '#172D52' : '#64748B'}
                      />
                      <span>Other Expenses</span>
                      <span className="tabular-nums mf-seg-count">{expenses.length}</span>
                    </button>
                  </div>
                </div>

                <div className="mf-records-card">
                  <div className="mf-records-card-head">
                    <div>
                      <h2>{activeTab === 'maintenance' ? 'Maintenance history' : 'Other expenses'}</h2>
                      <p>
                        {activeTab === 'maintenance'
                          ? 'Room repairs, upkeep, and their recorded cause.'
                          : 'Taxes, insurance, utilities, and property costs.'}
                      </p>
                    </div>
                    <button type="button" className="mf-add-btn" onClick={openNewForm}>
                      <AppIcon name="add" size={14} color="#FFFFFF" />
                      <span>{activeTab === 'maintenance' ? 'Add maintenance' : 'Add expense'}</span>
                    </button>
                  </div>

                  {rows.length === 0 ? (
                    <div className="mf-empty-state">
                      <div className="mf-empty-icon"><AppIcon name={activeTab === 'maintenance' ? 'maintenance' : 'expenses'} size={20} color="#64748B" /></div>
                      <strong>No {activeTab === 'maintenance' ? 'maintenance records' : 'other expenses'} yet</strong>
                      <span>Add the first entry for this property to track costs alongside rent collection.</span>
                      <button type="button" className="mf-add-btn" style={{ marginTop: '12px' }} onClick={openNewForm}>
                        <AppIcon name="add" size={14} color="#FFFFFF" /> Add record
                      </button>
                    </div>
                  ) : (
                    rows.map((record) => (
                      <article className="mf-record-row" key={record.id}>
                        <div className="mf-record-main">
                          <div className="mf-record-title-row">
                            <span className="mf-record-cat">{record.category}</span>
                            <span className={`mf-status-pill ${record.paymentStatus === 'PAID' ? 'paid' : 'unpaid'}`}>
                              {record.paymentStatus === 'PAID' ? <AppIcon name="check" size={11} color="#16A34A" /> : null}
                              {record.paymentStatus}
                            </span>
                          </div>
                          <p className="mf-record-desc">{record.description}</p>
                          <div className="mf-record-meta">
                            <span>{readableDate(record[dateKey])}</span>
                            {record.roomNumber && <span className="mf-room-chip">Room {record.roomNumber}</span>}
                            {activeTab === 'maintenance' && (
                              <span className={`mf-cause-pill cause-${record.cause?.toLowerCase()}`}>
                                {CAUSES.find((cause) => cause.value === record.cause)?.label || 'Other'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mf-record-side">
                          <span className="tabular-nums mf-record-amount">{money(record.amount)}</span>
                          <div className="mf-record-actions">
                            <button type="button" className="mf-icon-btn" aria-label="Edit record" title="Edit" onClick={() => openEditForm(record)}>
                              <AppIcon name="edit" size={14} />
                            </button>
                            <button type="button" className="mf-icon-btn danger" aria-label="Delete record" title="Delete" onClick={() => handleDelete(record)}>
                              <AppIcon name="delete" size={14} color="#DC2626" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </main>
        <BottomNav />

        {formOpen && (
          <div
            className="mf-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeForm();
            }}
          >
            <section className="mf-modal" role="dialog" aria-modal="true" aria-labelledby="mf-form-title">
              <div className="mf-modal-heading">
                <div>
                  <span className="mf-modal-eyebrow">{activeTab === 'maintenance' ? 'ROOM UPKEEP' : 'PROPERTY COST'}</span>
                  <h2 id="mf-form-title">{editing ? 'Edit' : 'Add'} {activeTab === 'maintenance' ? 'Maintenance' : 'Expense'}</h2>
                </div>
                <button type="button" data-modal-close="true" className="icon-btn-header" onClick={closeForm} aria-label="Close">
                  <AppIcon name="close" size={18} color="#64748B" />
                </button>
              </div>
              <form onSubmit={handleSave} className="mf-form">
                {activeTab === 'maintenance' && (
                  <label>
                    Room
                    <select required value={form.roomId} onChange={(event) => setForm({ ...form, roomId: event.target.value })}>
                      <option value="">Select a room</option>
                      {rooms.map((room) => <option key={room.roomId} value={room.roomId}>Room {room.roomNumber}</option>)}
                    </select>
                  </label>
                )}
                {activeTab === 'expenses' && (
                  <label>
                    Room (optional; leave blank for shared property costs)
                    <select value={form.roomId} onChange={(event) => setForm({ ...form, roomId: event.target.value })}>
                      <option value="">Entire property / shared</option>
                      {rooms.map((room) => <option key={room.roomId} value={room.roomId}>Room {room.roomNumber}</option>)}
                    </select>
                  </label>
                )}
                <div className="mf-form-grid">
                  <label>
                    {activeTab === 'maintenance' ? 'Maintenance date' : 'Expense date'}
                    <input type="date" required value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
                  </label>
                  <label>
                    Category
                    <select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                      <option value="">Select category</option>
                      {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                    </select>
                  </label>
                </div>
                {activeTab === 'maintenance' && (
                  <label>
                    Cause
                    <select value={form.cause} onChange={(event) => setForm({ ...form, cause: event.target.value })}>
                      {CAUSES.map((cause) => <option key={cause.value} value={cause.value}>{cause.label}</option>)}
                    </select>
                  </label>
                )}
                <label>
                  Description
                  <textarea required maxLength={2000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe the work or expense" />
                </label>
                <div className="mf-form-grid">
                  <label>
                    Amount (₹)
                    <input type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" />
                  </label>
                  <label>
                    Payment status
                    <select value={form.paymentStatus} onChange={(event) => setForm({ ...form, paymentStatus: event.target.value, paidDate: event.target.value === 'PAID' ? (form.paidDate || form.date) : '' })}>
                      <option value="UNPAID">Unpaid</option>
                      <option value="PAID">Paid</option>
                    </select>
                  </label>
                </div>
                {form.paymentStatus === 'PAID' && (
                  <label>
                    Paid date
                    <input type="date" value={form.paidDate} onChange={(event) => setForm({ ...form, paidDate: event.target.value })} />
                  </label>
                )}
                {formError && <div className="mf-form-error"><AppIcon name="overdue" size={15} color="#DC2626" />{formError}</div>}
                <div className="mf-modal-actions">
                  <button type="button" className="mf-secondary-btn" onClick={closeForm} disabled={saving}>Cancel</button>
                  <button type="submit" className="mf-primary-btn" disabled={saving}>
                    {saving ? <Loader2 size={16} className="mf-spin" /> : <AppIcon name="check" size={16} color="#FFFFFF" />}
                    {saving ? 'Saving…' : 'Save record'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
