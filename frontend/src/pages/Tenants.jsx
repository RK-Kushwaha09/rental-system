import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppIcon, IconTile } from '../components/AppIcons';
import BottomNav from '../components/BottomNav';
import PropertyHeader from '../components/dashboard/PropertyHeader';
import { VasatiqLoadingState } from '../components/VasatiqLogo';
import { usePropertySetup } from '../context/PropertySetupContext';
import { tenantAPI, propertyAPI } from '../services/api';

export default function Tenants() {
  const navigate = useNavigate();
  const { propertyName: setupPropName, owner } = usePropertySetup();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ACTIVE'); // Default strictly to ACTIVE so vacated ex-roommates don't clutter main frame!
  const [tenantsList, setTenantsList] = useState([]);
  const [vacantRooms, setVacantRooms] = useState([]);
  const [propertyData, setPropertyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isVacatedTenant = (t) => {
    return t.status === 'INACTIVE' || t.agreementStatus === 'Vacated' || !t.roomNumber || t.roomNumber === '-';
  };

  const handleDeleteTenant = async (tenantId, tenantName) => {
    if (!window.confirm(`Are you sure you want to permanently delete ex-tenant "${tenantName}"? This cannot be undone.`)) {
      return;
    }
    try {
      await tenantAPI.deleteTenant(tenantId);
      setTenantsList((prev) => prev.filter((t) => String(t.id) !== String(tenantId) && String(t.tenantId) !== String(tenantId)));
    } catch (err) {
      alert(err?.message || 'Failed to delete tenant');
    }
  };

  // Load real data from backend
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [tenants, rooms, prop] = await Promise.all([
        tenantAPI.getAll(),
        propertyAPI.getRoomsInventory().catch(() => []),
        propertyAPI.getProperty().catch(() => null),
      ]);
      setTenantsList(tenants || []);
      const sortedVacant = (rooms || [])
        .filter((r) => r.status === 'VACANT')
        .sort((a, b) => String(a.roomNumber || '').localeCompare(String(b.roomNumber || ''), undefined, { numeric: true }));
      setVacantRooms(sortedVacant);
      if (prop) setPropertyData(prop);
    } catch (err) {
      console.error('Failed to load tenants:', err);
      setError(err?.message || 'Failed to load tenants data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered tenants based on search and active tab
  const filteredTenants = useMemo(() => {
    return tenantsList.filter((tenant) => {
      const query = searchQuery.toLowerCase().trim();
      const name = (tenant.name || tenant.fullName || '').toLowerCase();
      const roomNum = (tenant.roomNumber || tenant.unitNumber || '').toLowerCase();
      const mobile = (tenant.mobile || '').toLowerCase();

      const matchesSearch = !query || name.includes(query) || roomNum.includes(query) || mobile.includes(query);
      if (!matchesSearch) return false;

      const isVacated = isVacatedTenant(tenant);

      if (activeFilter === 'ACTIVE') return !isVacated;
      if (activeFilter === 'VACATED') return isVacated;
      if (activeFilter === 'ALL') return true;
      return true;
    });
  }, [tenantsList, searchQuery, activeFilter]);

  const activeCount = tenantsList.filter((t) => !isVacatedTenant(t)).length;
  const vacatedCount = tenantsList.filter((t) => isVacatedTenant(t)).length;

  const filteredVacantRooms = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return vacantRooms;
    return vacantRooms.filter((r) => {
      const rNum = String(r.roomNumber || '').toLowerCase();
      const rFloor = String(r.floor || '').toLowerCase();
      const rType = String(r.type || '').toLowerCase();
      return rNum.includes(query) || rFloor.includes(query) || rType.includes(query);
    });
  }, [vacantRooms, searchQuery]);

  const activeSectionTitle =
    activeFilter === 'ACTIVE'
      ? 'ACTIVE TENANTS'
      : activeFilter === 'VACATED'
      ? 'EX-TENANTS'
      : 'ALL TENANTS';

  const showOnboardSection =
    filteredVacantRooms.length > 0 &&
    (activeFilter === 'ACTIVE' || activeFilter === 'ALL' || searchQuery.trim() !== '');

  const displayPropertyName =
    propertyData?.propertyName || setupPropName || 'My Property';

  return (
    <div className="app-viewport">
      <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PropertyHeader
          propertyName={displayPropertyName}
          ownerName={owner?.fullName}
          showContextStrip={false}
          onSwitchProperty={() => navigate('/properties/select')}
          onOpenSettings={() => navigate('/more')}
          onNavigate={(path) => navigate(path)}
        />

        {/* Content Body */}
        <div className="app-content" style={{ padding: '16px', gap: '14px', flex: 1, paddingBottom: '96px' }}>
          {/* Title Row with Badge & Add Tenant Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1 style={{ fontSize: '22px', fontWeight: 800 }}>Tenants</h1>
              <span
                style={{
                  backgroundColor: '#EFF6FF',
                  color: 'var(--color-interactive)',
                  borderRadius: '9999px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {activeCount} Active
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/tenants/new')}
              style={{
                backgroundColor: 'var(--color-primary)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <AppIcon name="onboarding" size={18} color="#FFFFFF" />
              <span>Add Tenant</span>
            </button>
          </div>

          {/* Search Bar */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              padding: '0 12px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: 'var(--shadow-subtle)',
            }}
          >
            <AppIcon name="search" size={18} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search tenant by name, mobile, or room..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontSize: '13.5px',
                width: '100%',
                background: 'transparent',
                color: 'var(--color-text-main)',
              }}
            />
          </div>

          {/* Filter Tabs */}
          <div className="filter-tabs-row">
            <button
              type="button"
              onClick={() => setActiveFilter('ACTIVE')}
              className={`filter-tab ${activeFilter === 'ACTIVE' ? 'active' : ''}`}
            >
              ACTIVE ({activeCount})
            </button>
            {vacatedCount > 0 && (
              <button
                type="button"
                onClick={() => setActiveFilter('VACATED')}
                className={`filter-tab ${activeFilter === 'VACATED' ? 'active' : ''}`}
              >
                EX-TENANTS ({vacatedCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveFilter('ALL')}
              className={`filter-tab ${activeFilter === 'ALL' ? 'active' : ''}`}
            >
              ALL ({tenantsList.length})
            </button>
          </div>

          {/* Loading Indicator */}
          {loading && (
            <VasatiqLoadingState message="Loading tenants..." />
          )}

          {/* Error Message */}
          {error && (
            <div style={{ backgroundColor: '#FEE2E2', border: '1px solid #FECACA', borderRadius: '12px', padding: '12px 14px', color: '#DC2626', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AppIcon name="overdue" size={18} color="#DC2626" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Tenants List or Empty State */}
          {!loading && (
            <>
              {tenantsList.length === 0 ? (
                /* Clean Empty State */
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--color-border)',
                    borderRadius: '16px',
                    padding: '36px 20px',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                    boxShadow: 'var(--shadow-subtle)',
                  }}
                >
                  <IconTile name="onboarding" tone="active" boxSize={52} iconSize={22} radius={16} />
                  <div>
                    <div style={{ fontSize: '17px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      No tenants yet
                    </div>
                    <p style={{ fontSize: '13px', color: '#64748B', marginTop: '4px', maxWidth: '300px', lineHeight: '1.4' }}>
                      Add your first tenant to start managing your property.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (vacantRooms.length > 0) {
                        navigate(`/tenants/new?room=${vacantRooms[0].roomNumber}`);
                      } else {
                        navigate('/tenants/new');
                      }
                    }}
                    style={{
                      backgroundColor: 'var(--color-primary)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '10px 20px',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                      marginTop: '4px',
                    }}
                  >
                    <AppIcon name="onboarding" size={18} color="#FFFFFF" />
                    <span>Add Your First Tenant</span>
                  </button>
                </div>
              ) : filteredTenants.length === 0 ? (
                !showOnboardSection ? (
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid var(--color-border)',
                      borderRadius: '16px',
                      padding: '28px 20px',
                      textAlign: 'center',
                      color: '#64748B',
                      fontSize: '13.5px',
                    }}
                  >
                    No tenants match your search criteria.
                  </div>
                ) : null
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: activeFilter === 'VACATED' ? '#94A3B8' : '#16A34A',
                        }}
                      />
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#334155', letterSpacing: '0.05em' }}>
                        {activeSectionTitle}
                      </span>
                      <span
                        style={{
                          backgroundColor: '#EFF6FF',
                          color: 'var(--color-interactive)',
                          border: '1px solid #DBEAFE',
                          borderRadius: '9999px',
                          padding: '1px 8px',
                          fontSize: '11px',
                          fontWeight: 800,
                        }}
                      >
                        {filteredTenants.length}
                      </span>
                    </div>
                  </div>

                  <div className="page-cards-grid">
                    {filteredTenants.map((tenant) => {
                      const isVacated = isVacatedTenant(tenant);
                      const displayName = tenant.name || tenant.fullName || 'Tenant';
                      const displayRoom = tenant.roomNumber || tenant.unitNumber || '-';
                      const displayFloor = tenant.floor || 'Ground Fl';
                      const initials = tenant.initials || displayName.slice(0, 2).toUpperCase() || 'TN';

                      return (
                        <div key={tenant.id} className="tenant-card">
                          <div
                            onClick={() => navigate(`/tenants/${encodeURIComponent(tenant.tenantId || tenant.id)}`)}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: 'pointer' }}
                          >
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                              <div
                                className="tenant-avatar"
                                style={{ backgroundColor: tenant.avatarBg || '#DBEAFE', color: tenant.avatarColor || '#1E40AF' }}
                              >
                                {initials}
                              </div>

                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontSize: '16px', fontWeight: 800 }}>{displayName}</span>
                                  <span
                                    style={{
                                      backgroundColor: isVacated ? '#F1F5F9' : '#DCFCE7',
                                      color: isVacated ? '#475569' : '#166534',
                                      borderRadius: '4px',
                                      padding: '1px 5px',
                                      fontSize: '10px',
                                      fontWeight: 800,
                                    }}
                                  >
                                    {isVacated ? 'VACATED' : 'ACTIVE'}
                                  </span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '1px' }}>
                                  Room {displayRoom} • {displayFloor}
                                </div>
                              </div>
                            </div>

                            <span
                              style={{
                                backgroundColor: isVacated ? '#F1F5F9' : '#EFF6FF',
                                color: isVacated ? '#64748B' : 'var(--color-interactive)',
                                borderRadius: '9999px',
                                padding: '3px 8px',
                                fontSize: '11px',
                                fontWeight: 700,
                              }}
                            >
                              {isVacated ? 'Vacated' : (tenant.agreementStatus || 'Active Agreement')}
                            </span>
                          </div>

                        <div
                          style={{
                            backgroundColor: '#F8FAFC',
                            borderRadius: '8px',
                            padding: '6px 10px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '12px',
                            color: '#64748B',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <AppIcon name="contact" size={15} color="#64748B" />
                            <span>{tenant.mobile || '-'}</span>
                          </div>
                          <div>Joined: {tenant.joinedDate || 'Recently'}</div>
                        </div>

                        {tenant.emergencyContact && (
                          <div style={{ fontSize: '11.5px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>Emergency Contact:</span>
                            <strong style={{ color: 'var(--color-text-main)' }}>{tenant.emergencyContact}</strong>
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => navigate(`/tenants/${encodeURIComponent(tenant.tenantId || tenant.id)}`)}
                            className="tenant-btn-sm tenant-btn-light"
                            style={{ flex: 1 }}
                          >
                            <AppIcon name="tenantProfile" size={16} color="#64748B" />
                            <span>Profile</span>
                          </button>
                          {!isVacated && displayRoom !== '-' && (
                            <button
                              type="button"
                              onClick={() => navigate(`/rooms/${displayRoom}`)}
                              className="tenant-btn-sm tenant-btn-light"
                              style={{ flex: 1 }}
                            >
                              <AppIcon name="room" size={16} color="#64748B" />
                              <span>Room</span>
                            </button>
                          )}
                          {isVacated && (
                            <button
                              type="button"
                              onClick={() => handleDeleteTenant(tenant.id || tenant.tenantId, displayName)}
                              className="tenant-btn-sm"
                              style={{
                                flex: 1,
                                backgroundColor: '#FEE2E2',
                                color: '#DC2626',
                                border: '1px solid #FECACA',
                                borderRadius: '8px',
                                padding: '6px 10px',
                                fontSize: '12px',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                cursor: 'pointer',
                              }}
                              title="Delete Ex-Tenant Record"
                            >
                              <AppIcon name="delete" size={16} color="#DC2626" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Onboard Tenant Section (Bottom): Shows ALL Vacant Rooms cleanly */}
          {!loading && showOnboardSection && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                borderTop: '1px solid #E2E8F0',
                paddingTop: '14px',
                marginTop: '4px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', padding: '0 2px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#D97706',
                    }}
                  />
                  <span style={{ fontSize: '12px', fontWeight: 800, color: '#334155', letterSpacing: '0.05em' }}>
                    ONBOARD TENANT
                  </span>
                  <span
                    style={{
                      backgroundColor: '#FEF3C7',
                      color: '#B45309',
                      border: '1px solid #FDE68A',
                      borderRadius: '9999px',
                      padding: '1px 8px',
                      fontSize: '11px',
                      fontWeight: 800,
                    }}
                  >
                    {filteredVacantRooms.length} Vacant {filteredVacantRooms.length === 1 ? 'Room' : 'Rooms'}
                  </span>
                </div>
                <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                  Ready for new tenant move-in
                </span>
              </div>

              <div className="page-cards-grid">
                {filteredVacantRooms.map((vRoom) => (
                  <div
                    key={vRoom.id || vRoom.roomNumber}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '16px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '12px',
                      boxShadow: 'var(--shadow-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <IconTile name="vacant" tone="warning" boxSize={40} iconSize={20} radius={10} />
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                            Room {vRoom.roomNumber}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748B', marginTop: '1px' }}>
                            {vRoom.type || 'Single'} • {vRoom.floor || 'Ground Floor'}
                          </div>
                        </div>
                      </div>

                      <span
                        style={{
                          backgroundColor: '#FEF3C7',
                          color: '#B45309',
                          border: '1px solid #FDE68A',
                          borderRadius: '9999px',
                          padding: '3px 8px',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          letterSpacing: '0.03em',
                        }}
                      >
                        VACANT
                      </span>
                    </div>

                    <div
                      style={{
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '10px',
                        padding: '8px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '12px',
                      }}
                    >
                      <span style={{ color: '#64748B', fontWeight: 600 }}>Expected Rent</span>
                      <span className="tabular-nums" style={{ fontWeight: 800, color: '#0F172A' }}>
                        ₹{Number(vRoom.monthlyRent || 0).toLocaleString('en-IN')}/mo
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/tenants/new?room=${encodeURIComponent(vRoom.roomNumber)}`)}
                      style={{
                        width: '100%',
                        height: '42px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--color-interactive)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '13.5px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '7px',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(29, 78, 216, 0.22)',
                      }}
                    >
                      <AppIcon name="onboarding" size={18} color="#FFFFFF" />
                      <span>Onboard to Room {vRoom.roomNumber}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <BottomNav />
      </div>
    </div>
  );
}
