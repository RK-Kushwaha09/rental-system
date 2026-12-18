import React from 'react';

/**
 * Custom Vasatiq geometric brand mark:
 * Architectural pitched house roof with crisp angled eaves, parallel-beveled
 * geometric V arms, and a distinctive arched doorway + threshold sill centered
 * inside the courtyard.
 *
 * - variant="dark": Deep Navy (#172D52) tile with White roof/doorway and Electric/Sky Blue V
 * - variant="light": Electric Blue (#2563EB) roof and Deep Navy (#172D52) V/doorway
 * - variant="mark": Geometric emblem with transparent background
 */
export default function VasatiqLogo({
  size = 36,
  variant = 'dark',
  rounded = '26%',
  className = '',
  style = {},
}) {
  const isDarkTile = variant === 'dark';
  const roofColor = isDarkTile ? '#FFFFFF' : '#2563EB';
  const vLeftColor = isDarkTile ? '#63B3FF' : '#172D52';
  const vRightColor = isDarkTile ? '#2563EB' : '#172D52';
  const doorFrameColor = isDarkTile ? '#FFFFFF' : '#172D52';
  const doorInnerColor = isDarkTile ? '#172D52' : '#F8FAFC';
  const sillColor = isDarkTile ? '#63B3FF' : '#2563EB';

  return (
    <span
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: isDarkTile ? rounded : 0,
        backgroundColor: isDarkTile ? '#172D52' : 'transparent',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: isDarkTile ? '0 4px 12px rgba(23, 45, 82, 0.24)' : 'none',
        ...style,
      }}
      aria-hidden="true"
    >
      <svg
        width={isDarkTile ? Math.round(size * 0.76) : size}
        height={isDarkTile ? Math.round(size * 0.76) : size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Architectural pitched house roof with clean angled eaves */}
        <path
          d="M24 7.5L41.5 22L38.6 25.1L24 13.1L9.4 25.1L6.5 22L24 7.5Z"
          fill={roofColor}
        />

        {/* Faceted geometric V arms beveled parallel to the roof slope */}
        <path
          d="M11.8 25.5L15.6 22.4L24 34.4V41.2C23.5 41.2 23.05 40.96 22.76 40.54L11.8 25.5Z"
          fill={vLeftColor}
        />
        <path
          d="M36.2 25.5L32.4 22.4L24 34.4V41.2C24.5 41.2 24.95 40.96 25.24 40.54L36.2 25.5Z"
          fill={vRightColor}
        />

        {/* Distinctive architectural arched doorway centered inside the V courtyard */}
        <path
          d="M20.6 30.4V24.6C20.6 22.72 22.12 21.2 24 21.2C25.88 21.2 27.4 22.72 27.4 24.6V30.4H20.6Z"
          fill={doorFrameColor}
        />
        <path
          d="M22.4 30.4V25.1C22.4 24.22 23.12 23.5 24 23.5C24.88 23.5 25.6 24.22 25.6 25.1V30.4H22.4Z"
          fill={doorInnerColor}
        />
        {/* Threshold sill bar grounding the doorway */}
        <rect x="19.3" y="30.2" width="9.4" height="1.8" rx="0.9" fill={sillColor} />
      </svg>
    </span>
  );
}

/**
 * Branded SaaS loading state block for Vasatiq screens.
 */
export function VasatiqLoadingState({ message = 'Loading Vasatiq workspace...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        padding: '44px 20px',
        textAlign: 'center',
        flex: 1,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '60px',
          height: '60px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '18px',
            border: '2.5px solid #DBEAFE',
            borderTopColor: '#2563EB',
            animation: 'spin 0.9s linear infinite',
          }}
        />
        <VasatiqLogo size={42} variant="dark" rounded="12px" />
      </div>
      <div>
        <div
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '15px',
            fontWeight: 800,
            color: '#172D52',
            letterSpacing: '-0.01em',
          }}
        >
          Vasatiq
        </div>
        <div style={{ fontSize: '12.5px', color: '#64748B', fontWeight: 600, marginTop: '3px' }}>
          {message}
        </div>
      </div>
    </div>
  );
}
