import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import PropertyHeader from '../components/dashboard/PropertyHeader';
import { VasatiqLoadingState } from '../components/VasatiqLogo';
import { AppIcon, IconTile } from '../components/AppIcons';
import { usePropertySetup } from '../context/PropertySetupContext';
import { propertyAPI } from '../services/api';

export default function Rooms() {
  const navigate = useNavigate();
  const { propertyName: ctxPropName, owner, defaultMonthlyRent: ctxRent, defaultElectricityRate: ctxRate } = usePropertySetup();

  const [roomsList, setRoomsList] = useState([]);
  const [propertyDetails, setPropertyDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('ALL'); // 'ALL' | 'OCCUPIED' | 'VACANT'

  // Add Room Modal State
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomRent, setNewRoomRent] = useState('');
  const [newRoomElectricityRate, setNewRoomElectricityRate] = useState('');
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);

  /**
   * Automatically calculates the next available room number based on existing room numbers.
   * Finds the first gap in sequence, or max + 1.
   * e.g. [101] -> 102; [101, 102, 104] -> 103; [101..104] -> 105.
   */
  const getNextAvailableRoomNumber = (rooms) => {
    if (!rooms || rooms.length === 0) return '101';

    const nums = rooms
      .map((r) => {
        const val = typeof r === 'object' ? r.roomNumber : r;
        const parsed = parseInt(String(val).replace(/\D/g, ''), 10);
        return isNaN(parsed) ? null : parsed;
      })
      .filter((n) => n !== null);

    if (nums.length === 0) return '101';

    const numSet = new Set(nums);
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const base = min >= 100 ? Math.floor(min / 100) * 100 + 1 : 1;

    for (let candidate = base; candidate <= max; candidate++) {
      if (!numSet.has(candidate)) {
        return String(candidate);
      }
    }
    return String(max + 1);
  };

  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      const [roomsData, propData] = await Promise.all([
        propertyAPI.getRoomsInventory(),
        propertyAPI.getProperty().catch(() => null),
      ]);
      setRoomsList(Array.isArray(roomsData) ? roomsData : []);
      if (propData) {
        setPropertyDetails(propData);
      }
    } catch (err) {
      console.error('Failed to load rooms:', err);
      if (err.status === 401) {
        navigate('/login');
        return;
      }
      setError(err.message || 'Failed to load rooms inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return roomsList.filter((room) => {
      if (activeFilter === 'ALL') return true;
      if (activeFilter === 'OCCUPIED') return room.status === 'OCCUPIED';
      if (activeFilter === 'VACANT') return room.status === 'VACANT';
      return true;
    });
  }, [roomsList, activeFilter]);

  const occupiedCount = roomsList.filter((r) => r.status === 'OCCUPIED').length;
  const vacantCount = roomsList.filter((r) => r.status === 'VACANT').length;
  const totalPotential = roomsList.reduce((sum, r) => sum + (Number(r.monthlyRent) || 0), 0);
  const activeRent = roomsList
    .filter((r) => r.status === 'OCCUPIED')
    .reduce((sum, r) => sum + (Number(r.monthlyRent) || 0), 0);
  const occupancyRate = roomsList.length > 0 ? Math.round((occupiedCount / roomsList.length) * 100) : 0;

  // Duplicate room check
  const isDuplicateNumber = useMemo(() => {
    const trimmed = String(newRoomNumber || '').trim().toLowerCase();
    if (!trimmed) return false;
    return roomsList.some((r) => String(r.roomNumber || '').trim().toLowerCase() === trimmed);
  }, [newRoomNumber, roomsList]);

  const handleOpenAddModal = async () => {
    try {
      const [roomsData, propData] = await Promise.all([
        propertyAPI.getRoomsInventory(),
        propertyAPI.getProperty().catch(() => null),
      ]);
      const currentRooms = Array.isArray(roomsData) ? roomsData : roomsList;
      setRoomsList(currentRooms);
      if (propData) {
        setPropertyDetails(propData);
      }

      const suggested = getNextAvailableRoomNumber(currentRooms);
      setNewRoomNumber(suggested);

      const propDefaultRent =
        propData?.defaultBaseRent ??
        propData?.defaultMonthlyRent ??
        propertyDetails?.defaultBaseRent ??
        ctxRent ??
        '';
      setNewRoomRent(propDefaultRent !== '' && propDefaultRent !== null ? propDefaultRent : '');

      const propDefaultRate =
        propData?.defaultElectricityRate ??
        propertyDetails?.defaultElectricityRate ??
        ctxRate ??
        '';
      setNewRoomElectricityRate(propDefaultRate !== '' && propDefaultRate !== null ? propDefaultRate : '');
    } catch {
      const suggested = getNextAvailableRoomNumber(roomsList);
      setNewRoomNumber(suggested);
      const propDefaultRent = propertyDetails?.defaultBaseRent ?? ctxRent ?? '';
      setNewRoomRent(propDefaultRent !== '' && propDefaultRent !== null ? propDefaultRent : '');
      const propDefaultRate = propertyDetails?.defaultElectricityRate ?? ctxRate ?? '';
      setNewRoomElectricityRate(propDefaultRate !== '' && propDefaultRate !== null ? propDefaultRate : '');
    }

    setModalError(null);
    setShowAddRoomModal(true);
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    const trimmedNum = String(newRoomNumber || '').trim();
    if (!trimmedNum) {
      setModalError('Please enter a room number.');
      return;
    }
    if (isDuplicateNumber) {
      setModalError(`Room ${trimmedNum} already exists in this property.`);
      return;
    }

    try {
      setModalSubmitting(true);
      setModalError(null);

      const parsedRent = newRoomRent !== '' && !isNaN(Number(newRoomRent))
        ? Number(newRoomRent)
        : (propertyDetails?.defaultBaseRent ?? 0);

      const parsedRate = newRoomElectricityRate !== '' && !isNaN(Number(newRoomElectricityRate))
        ? Number(newRoomElectricityRate)
        : (propertyDetails?.defaultElectricityRate ?? 0);

      await propertyAPI.createRoom({
        roomNumber: trimmedNum,
        monthlyRent: parsedRent,
        electricityRate: parsedRate,
        floor: 'Ground Fl',
        roomType: 'Single',
      });

      setShowAddRoomModal(false);
      setNewRoomNumber('');
      await fetchRooms();
    } catch (err) {
      console.error('Failed to create room:', err);
      setModalError(err.message || 'Failed to add room.');
    } finally {
      setModalSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="app-viewport">
        <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <PropertyHeader
            propertyName={ctxPropName || 'My Property'}
            ownerName={owner?.fullName}
            showContextStrip={false}
            onSwitchProperty={() => navigate('/properties/select')}
            onOpenSettings={() => navigate('/more')}
            onNavigate={(path) => navigate(path)}
          />
          <VasatiqLoadingState message="Loading rooms inventory..." />
          <BottomNav />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-viewport">
        <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <PropertyHeader
            propertyName={ctxPropName || 'My Property'}
            ownerName={owner?.fullName}
            showContextStrip={false}
            onSwitchProperty={() => navigate('/properties/select')}
            onOpenSettings={() => navigate('/more')}
            onNavigate={(path) => navigate(path)}
          />
          <div className="app-content" style={{ padding: '40px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', flex: 1, textAlign: 'center' }}>
            <AppIcon name="outstanding" size={34} color="#DC2626" />
            <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-text-main)' }}>{error}</div>
            <button
              type="button"
              onClick={fetchRooms}
              style={{
                backgroundColor: 'var(--color-interactive)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 20px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Retry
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
        <PropertyHeader
          propertyName={propertyDetails?.propertyName || ctxPropName || 'My Property'}
          ownerName={owner?.fullName}
          showContextStrip={false}
          onSwitchProperty={() => navigate('/properties/select')}
          onOpenSettings={() => navigate('/more')}
          onNavigate={(path) => navigate(path)}
        />

        {/* Content Body */}
        <div className="app-content" style={{ padding: '16px', gap: '16px', flex: 1, paddingBottom: '96px' }}>
          {/* Page Title & Add Room Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginTop: '2px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text-main)' }}>
                  Rooms
                </h1>
                <span
                  style={{
                    backgroundColor: '#EFF6FF',
                    color: 'var(--color-interactive)',
                    border: '1px solid #DBEAFE',
                    borderRadius: '9999px',
                    padding: '2px 9px',
                    fontSize: '11px',
                    fontWeight: 800,
                  }}
                >
                  {roomsList.length} Total
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#64748B', marginTop: '3px' }}>
                {propertyDetails?.propertyName || ctxPropName || 'My Property'} • {occupiedCount} occupied, {vacantCount} available
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenAddModal}
              style={{
                backgroundColor: 'var(--color-interactive)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '9px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(29, 78, 216, 0.25)',
                flexShrink: 0,
              }}
            >
              <AppIcon name="add" size={18} color="#FFFFFF" />
              <span>Add Room</span>
            </button>
          </div>

          {/* Rooms & Occupancy Summary Card (Matches Home & Bills Overview Style) */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              boxShadow: 'var(--shadow-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <IconTile name="property" tone="active" boxSize={28} iconSize={15} radius={8} />
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748B', letterSpacing: '0.05em' }}>
                  MONTHLY RENT POTENTIAL
                </span>
              </div>

              <span
                style={{
                  backgroundColor: occupancyRate >= 70 ? '#DCFCE7' : '#EFF6FF',
                  color: occupancyRate >= 70 ? '#166534' : 'var(--color-interactive)',
                  border: `1px solid ${occupancyRate >= 70 ? '#BBF7D0' : '#DBEAFE'}`,
                  borderRadius: '9999px',
                  padding: '2px 9px',
                  fontSize: '11px',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <AppIcon name="financialActivity" size={14} color={occupancyRate >= 70 ? '#166534' : '#2563EB'} />
                <span>{occupancyRate}% Occupied</span>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div className="tabular-nums" style={{ fontSize: '26px', fontWeight: 900, color: '#0F172A', lineHeight: 1.05, letterSpacing: '-0.02em' }}>
                ₹{Number(totalPotential).toLocaleString('en-IN')}
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B', marginLeft: '4px' }}>/mo</span>
              </div>
              <span className="tabular-nums" style={{ fontSize: '12px', fontWeight: 700, color: '#16A34A' }}>
                ₹{Number(activeRent).toLocaleString('en-IN')} active rent
              </span>
            </div>

            {/* Occupancy Progress Bar */}
            <div
              style={{
                width: '100%',
                height: '6px',
                backgroundColor: '#F1F5F9',
                borderRadius: '9999px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${roomsList.length > 0 ? Math.min(100, Math.max(4, occupancyRate)) : 0}%`,
                  height: '100%',
                  backgroundColor: occupancyRate >= 70 ? '#16A34A' : 'var(--color-interactive)',
                  borderRadius: '9999px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>

            {/* 3 Clean Clickable Stat Columns */}
            <div
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '12px',
                padding: '10px 8px',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '4px',
                border: '1px solid #E2E8F0',
              }}
            >
              <div onClick={() => setActiveFilter('ALL')} style={{ textAlign: 'center', cursor: 'pointer' }}>
                <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Total Rooms</div>
                <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                  {roomsList.length}
                </div>
              </div>

              <div onClick={() => setActiveFilter('OCCUPIED')} style={{ textAlign: 'center', cursor: 'pointer', borderLeft: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Occupied</div>
                <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#16A34A', marginTop: '2px' }}>
                  {occupiedCount}
                </div>
              </div>

              <div onClick={() => setActiveFilter('VACANT')} style={{ textAlign: 'center', cursor: 'pointer', borderLeft: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Vacant</div>
                <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: vacantCount > 0 ? '#D97706' : '#0F172A', marginTop: '2px' }}>
                  {vacantCount}
                </div>
              </div>
            </div>
          </div>

          {/* Filter Tabs */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveFilter('ALL')}
              style={{
                backgroundColor: activeFilter === 'ALL' ? 'var(--color-interactive)' : '#FFFFFF',
                color: activeFilter === 'ALL' ? '#FFFFFF' : '#475569',
                border: activeFilter === 'ALL' ? '1px solid var(--color-interactive)' : '1px solid var(--color-border)',
                borderRadius: '9999px',
                padding: '6px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: activeFilter === 'ALL' ? '0 2px 8px rgba(29, 78, 216, 0.22)' : 'var(--shadow-subtle)',
                transition: 'all 0.15s ease',
              }}
            >
              All ({roomsList.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('OCCUPIED')}
              style={{
                backgroundColor: activeFilter === 'OCCUPIED' ? 'var(--color-interactive)' : '#FFFFFF',
                color: activeFilter === 'OCCUPIED' ? '#FFFFFF' : '#475569',
                border: activeFilter === 'OCCUPIED' ? '1px solid var(--color-interactive)' : '1px solid var(--color-border)',
                borderRadius: '9999px',
                padding: '6px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: activeFilter === 'OCCUPIED' ? '0 2px 8px rgba(29, 78, 216, 0.22)' : 'var(--shadow-subtle)',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: activeFilter === 'OCCUPIED' ? '#FFFFFF' : '#16A34A' }} />
              <span>Occupied ({occupiedCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter('VACANT')}
              style={{
                backgroundColor: activeFilter === 'VACANT' ? 'var(--color-interactive)' : '#FFFFFF',
                color: activeFilter === 'VACANT' ? '#FFFFFF' : '#475569',
                border: activeFilter === 'VACANT' ? '1px solid var(--color-interactive)' : '1px solid var(--color-border)',
                borderRadius: '9999px',
                padding: '6px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: activeFilter === 'VACANT' ? '0 2px 8px rgba(29, 78, 216, 0.22)' : 'var(--shadow-subtle)',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: activeFilter === 'VACANT' ? '#FFFFFF' : '#D97706' }} />
              <span>Vacant ({vacantCount})</span>
            </button>
          </div>

          {/* Rooms Inventory List */}
          <div className="page-cards-grid">
            {filteredRooms.map((room) => {
              const isOccupied = room.status === 'OCCUPIED';

              return (
                <div
                  key={room.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: isOccupied ? '1px solid var(--color-border)' : '1px solid #E2E8F0',
                    borderRadius: '16px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: 'var(--shadow-subtle)',
                  }}
                >
                  {/* Room Card Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '11px',
                          backgroundColor: isOccupied ? '#EFF6FF' : '#F8FAFC',
                          border: isOccupied ? '1px solid #DBEAFE' : '1px solid #E2E8F0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '15px',
                          fontWeight: 900,
                          color: isOccupied ? 'var(--color-interactive)' : '#475569',
                        }}
                      >
                        {room.roomNumber}
                      </div>

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                            Room {room.roomNumber}
                          </span>
                          <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                            {room.floor}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '1px' }}>
                          {room.type}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        backgroundColor: isOccupied ? '#DCFCE7' : '#FEF3C7',
                        color: isOccupied ? '#166534' : '#B45309',
                        border: isOccupied ? '1px solid #BBF7D0' : '1px solid #FDE68A',
                        borderRadius: '9999px',
                        padding: '3px 9px',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        letterSpacing: '0.04em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <AppIcon name={isOccupied ? 'occupied' : 'vacant'} size={13} color={isOccupied ? '#166534' : '#B45309'} />
                      {room.status}
                    </span>
                  </div>

                  {/* Tenant Strip (if occupied) */}
                  {isOccupied && (
                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        borderRadius: '12px',
                        padding: '10px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#EFF6FF',
                            color: '#1E40AF',
                            border: '1px solid #DBEAFE',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            fontWeight: 800,
                            flexShrink: 0,
                          }}
                        >
                          {room.tenantInitials || 'AP'}
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {room.tenantName}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                            {room.tenantMobile}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexShrink: 0 }}>
                        <a
                          href={`tel:${room.tenantMobile?.replace(/\s+/g, '')}`}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#2563EB',
                            textDecoration: 'none',
                          }}
                          title="Call Tenant"
                        >
                          <AppIcon name="contact" size={16} color="#2563EB" />
                        </a>

                        <a
                          href={`https://wa.me/${room.tenantMobile?.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#16A34A',
                            textDecoration: 'none',
                          }}
                          title="WhatsApp Message"
                        >
                          <AppIcon name="whatsapp" size={16} color="#16A34A" />
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Vacant Onboarding Strip */}
                  {!isOccupied && (
                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        borderRadius: '12px',
                        padding: '10px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <IconTile name="onboarding" tone="warning" boxSize={36} iconSize={18} radius={10} />

                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                          {room.onboardingTitle || 'Ready for Onboarding'}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '1px' }}>
                          {room.onboardingSubtitle || 'Generate lease agreement & issue key access'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Rates Row (2 Boxes) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        borderRadius: '10px',
                        padding: '9px 12px',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
                          {isOccupied ? 'Monthly Rent' : 'Standard Rent'}
                        </span>
                        {room.isCustomRent && (
                          <span
                            style={{
                              backgroundColor: '#EFF6FF',
                              color: 'var(--color-interactive)',
                              border: '1px solid #DBEAFE',
                              borderRadius: '4px',
                              padding: '0 4px',
                              fontSize: '9.5px',
                              fontWeight: 800,
                            }}
                          >
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginTop: '3px' }}>
                        ₹{Number(room.monthlyRent ?? propertyDetails?.defaultBaseRent ?? 0).toLocaleString('en-IN')}{' '}
                        <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>/mo</span>
                      </div>
                    </div>

                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        borderRadius: '10px',
                        padding: '9px 12px',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
                        Electricity
                      </div>
                      <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginTop: '3px' }}>
                        ₹{Number(room.electricityRate ?? propertyDetails?.defaultElectricityRate ?? 0).toFixed(2)}{' '}
                        <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>/unit</span>
                      </div>
                    </div>
                  </div>

                  {/* Meter Reading Logged (Room 101) */}
                  {room.meterStatus && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#475569' }}>
                        <AppIcon name="electricity" size={16} color="#16A34A" />
                        <span>{room.meterStatus}</span>
                      </div>

                      <span style={{ color: '#16A34A', fontWeight: 700, fontSize: '11.5px' }}>
                        Up to date
                      </span>
                    </div>
                  )}

                  {/* Pending Bill Warning (Room 204) */}
                  {room.pendingWarning && (
                    <div
                      style={{
                        backgroundColor: '#FEE2E2',
                        border: '1px solid #FECACA',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AppIcon name="invoice" size={18} color="#DC2626" />
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#991B1B' }}>
                            {room.pendingWarning}
                          </div>
                          <div className="tabular-nums" style={{ fontSize: '12.5px', fontWeight: 800, color: '#DC2626' }}>
                            ₹{Number(room.pendingAmount || 9239).toLocaleString('en-IN')} Due
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate('/payments/record')}
                        style={{
                          backgroundColor: '#DC2626',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '6px 14px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Collect
                      </button>
                    </div>
                  )}

                  {/* Bottom Action Buttons */}
                  {isOccupied ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/rooms/${room.roomNumber}`)}
                      style={{
                        width: '100%',
                        height: '40px',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '10px',
                        color: 'var(--color-text-main)',
                        fontSize: '13px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <span>View Room</span>
                      <AppIcon name="chevronRight" size={16} color="#2563EB" />
                    </button>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => navigate(`/rooms/${room.roomNumber}`)}
                        style={{
                          height: '40px',
                          backgroundColor: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: '10px',
                          color: 'var(--color-text-main)',
                          fontSize: '13px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        <span>View Room</span>
                        <AppIcon name="chevronRight" size={16} color="#64748B" />
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(`/tenants/new?room=${room.roomNumber}`)}
                        style={{
                          height: '40px',
                          backgroundColor: 'var(--color-interactive)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '10px',
                          fontSize: '13px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(29, 78, 216, 0.22)',
                        }}
                      >
                        <AppIcon name="add" size={18} color="#FFFFFF" />
                        <span>Add Tenant</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal: Add Room */}
        {showAddRoomModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 100,
              padding: '16px',
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '420px',
                backgroundColor: '#FFFFFF',
                borderRadius: '18px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 800 }}>Add New Room</h3>
                <button
                  type="button"
                  onClick={() => setShowAddRoomModal(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
                >
                  <AppIcon name="close" size={20} color="#64748B" />
                </button>
              </div>

              {modalError && (
                <div style={{ fontSize: '12px', color: '#DC2626', fontWeight: 600 }}>
                  {modalError}
                </div>
              )}

              <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Room Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 102"
                    value={newRoomNumber}
                    onChange={(e) => {
                      setNewRoomNumber(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    style={{
                      width: '100%',
                      height: '42px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      padding: '0 12px',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Monthly Rent (₹)
                    </label>
                    <input
                      type="number"
                      value={newRoomRent}
                      onChange={(e) => setNewRoomRent(e.target.value)}
                      style={{
                        width: '100%',
                        height: '40px',
                        borderRadius: '8px',
                        border: '1px solid var(--color-border)',
                        padding: '0 10px',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Electricity Rate (₹/unit)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newRoomElectricityRate}
                      onChange={(e) => setNewRoomElectricityRate(e.target.value)}
                      style={{
                        width: '100%',
                        height: '40px',
                        borderRadius: '8px',
                        border: '1px solid var(--color-border)',
                        padding: '0 10px',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddRoomModal(false)}
                    style={{
                      flex: 1,
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: '#F1F5F9',
                      border: 'none',
                      color: '#475569',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={modalSubmitting}
                    style={{
                      flex: 1,
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--color-interactive)',
                      border: 'none',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {modalSubmitting ? 'Adding...' : 'Add Room'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <BottomNav />
      </div>
    </div>
  );
}
