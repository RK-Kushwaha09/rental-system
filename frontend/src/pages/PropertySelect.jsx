import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, Check, MapPin, Plus, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import VasatiqLogo from '../components/VasatiqLogo';
import { usePropertySetup } from '../context/PropertySetupContext';
import { propertyAPI } from '../services/api';

export default function PropertySelect() {
  const navigate = useNavigate();
  const { selectedPropertyId, setSelectedPropertyId, resetSetup } = usePropertySetup();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    propertyAPI.getOwnedProperties()
      .then((result) => {
        if (!active) return;
        const ownedProperties = Array.isArray(result) ? result : [];
        setProperties(ownedProperties);
        const selectedExists = ownedProperties.some(
          (property) => String(property.id) === String(selectedPropertyId)
        );
        if (!selectedExists && ownedProperties.length > 0) {
          const defaultProperty = [...ownedProperties].sort((a, b) => Number(b.id) - Number(a.id))[0];
          setSelectedPropertyId(defaultProperty.id);
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Could not load your properties.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPropertyId, setSelectedPropertyId]);

  const selectProperty = (propertyId) => {
    setSelectedPropertyId(propertyId);
    navigate('/home', { replace: true });
  };

  const startPropertySetup = () => {
    resetSetup();
    navigate('/setup/property', { state: { propertySetupFlow: 'switch' } });
  };

  return (
    <AuthLayout
      title="Vasatiq Workspace"
      onBack={() => navigate('/home')}
      showClose={false}
      showUser={false}
    >
      <main className="app-content" style={{ gap: 20, paddingTop: 22 }}>
        <section style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              alignSelf: 'flex-start',
              padding: '5px 10px',
              borderRadius: 999,
              border: '1px solid #DBEAFE',
              background: '#EFF6FF',
              color: '#2563EB',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.04em',
            }}
          >
            <Sparkles size={13} /> WORKSPACE
          </span>
          <div>
            <h1 style={{ margin: 0, color: '#0F172A', fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Choose a property
            </h1>
            <p style={{ margin: '6px 0 0', color: '#64748B', fontSize: 13.5, lineHeight: 1.5 }}>
              Select which property you want to manage. Its rooms, tenants, bills, and payments will appear in the app.
            </p>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            style={{
              padding: 12,
              border: '1px solid #FECACA',
              borderRadius: 12,
              background: '#FEF2F2',
              color: '#B91C1C',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        <section aria-label="Your properties">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ color: '#334155', fontSize: 11, fontWeight: 800, letterSpacing: '0.06em' }}>
              YOUR PROPERTIES
            </span>
            {!loading && (
              <span
                style={{
                  padding: '4px 8px',
                  borderRadius: 999,
                  background: '#F1F5F9',
                  color: '#64748B',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {properties.length} {properties.length === 1 ? 'property' : 'properties'}
              </span>
            )}
          </div>

          {loading ? (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 16,
                border: '1px solid #E2E8F0',
                borderRadius: 14,
                background: '#FFFFFF',
                color: '#64748B',
                fontSize: 13,
              }}
            >
              <VasatiqLogo size={24} variant="dark" rounded="7px" /> Loading your Vasatiq properties…
            </div>
          ) : properties.length ? (
            <div style={{ display: 'grid', gap: 10 }}>
              {properties.map((property) => {
                const isSelected = String(property.id) === String(selectedPropertyId);
                return (
                  <button
                    type="button"
                    key={property.id}
                    onClick={() => selectProperty(property.id)}
                    aria-pressed={isSelected}
                    aria-label={`Select ${property.propertyName || 'unnamed property'}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      width: '100%',
                      padding: 14,
                      border: `1.5px solid ${isSelected ? '#2563EB' : '#E2E8F0'}`,
                      borderRadius: 14,
                      background: isSelected ? '#F8FBFF' : '#FFFFFF',
                      color: '#0F172A',
                      textAlign: 'left',
                      cursor: 'pointer',
                      boxShadow: isSelected ? '0 0 0 3px rgba(37, 99, 235, 0.08)' : '0 1px 2px rgba(15, 23, 42, 0.03)',
                    }}
                  >
                    <span
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: isSelected ? '#DBEAFE' : '#F1F5F9',
                        color: '#2563EB',
                        flexShrink: 0,
                      }}
                    >
                      <Building2 size={21} />
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 7 }}>
                        <strong style={{ fontSize: 14, fontWeight: 750 }}>
                          {property.propertyName || 'Unnamed property'}
                        </strong>
                        {isSelected && (
                          <span
                            style={{
                              padding: '3px 7px',
                              borderRadius: 999,
                              background: '#DBEAFE',
                              color: '#1D4ED8',
                              fontSize: 9,
                              fontWeight: 800,
                              letterSpacing: '0.04em',
                            }}
                          >
                            CURRENT
                          </span>
                        )}
                      </span>
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          marginTop: 5,
                          color: '#64748B',
                          fontSize: 12,
                        }}
                      >
                        <MapPin size={13} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {property.address || 'No address added'}
                        </span>
                      </span>
                      {property.propertyType && (
                        <span style={{ display: 'block', marginTop: 5, color: '#94A3B8', fontSize: 11 }}>
                          {property.propertyType}
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 25,
                        height: 25,
                        border: `1.5px solid ${isSelected ? '#2563EB' : '#CBD5E1'}`,
                        borderRadius: '50%',
                        background: isSelected ? '#2563EB' : '#FFFFFF',
                        color: '#FFFFFF',
                        flexShrink: 0,
                      }}
                    >
                      {isSelected && <Check size={15} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                padding: 16,
                border: '1px solid #E2E8F0',
                borderRadius: 14,
                background: '#FFFFFF',
              }}
            >
              <span
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#F1F5F9',
                  color: '#64748B',
                  flexShrink: 0,
                }}
              >
                <Building2 size={19} />
              </span>
              <span>
                <strong style={{ display: 'block', color: '#0F172A', fontSize: 13.5 }}>
                  No properties yet
                </strong>
                <span style={{ display: 'block', marginTop: 4, color: '#64748B', fontSize: 12.5, lineHeight: 1.45 }}>
                  Set up your first property to start managing rooms and tenant records.
                </span>
              </span>
            </div>
          )}
        </section>

        {!loading && (
          <button
            type="button"
            onClick={startPropertySetup}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              width: '100%',
              padding: 14,
              border: '1px solid #1D4ED8',
              borderRadius: 14,
              background: '#2563EB',
              color: '#FFFFFF',
              textAlign: 'left',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(37, 99, 235, 0.16)',
            }}
          >
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 38,
                height: 38,
                borderRadius: 11,
                background: 'rgba(255,255,255,0.16)',
                flexShrink: 0,
              }}
            >
              <Plus size={20} />
            </span>
            <span style={{ flex: 1 }}>
              <strong style={{ display: 'block', fontSize: 13.5, fontWeight: 750 }}>
                {properties.length ? 'Create another property' : 'Set up your first property'}
              </strong>
              <span style={{ display: 'block', marginTop: 3, color: '#DBEAFE', fontSize: 11.5 }}>
                Add property details, rooms, and pricing
              </span>
            </span>
            <ArrowRight size={18} />
          </button>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 9,
            padding: '11px 12px',
            border: '1px solid #DBEAFE',
            borderRadius: 12,
            background: '#EFF6FF',
            color: '#475569',
            fontSize: 11.5,
            lineHeight: 1.45,
          }}
        >
          <Check size={15} color="#2563EB" style={{ flexShrink: 0, marginTop: 1 }} />
          <span>Each property keeps its own rooms, tenants, bills, and payment records separate.</span>
        </div>
      </main>
    </AuthLayout>
  );
}
