import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BottomNav from '../components/BottomNav';
import PropertyHeader from '../components/dashboard/PropertyHeader';
import { VasatiqLoadingState } from '../components/VasatiqLogo';
import { AppIcon, IconTile } from '../components/AppIcons';
import { usePropertySetup } from '../context/PropertySetupContext';
import { billingAPI } from '../services/api';
import { formatBillingPeriodLabel } from '../utils/dateUtils';

const MONTH_ORDER = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12
};

const SHORT_MONTHS = {
  january: 'Jan', february: 'Feb', march: 'Mar', april: 'Apr',
  may: 'May', june: 'Jun', july: 'Jul', august: 'Aug',
  september: 'Sep', october: 'Oct', november: 'Nov', december: 'Dec',
};

function formatCompactMonth(label) {
  if (!label) return '';
  return String(label).replace(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi,
    (m) => SHORT_MONTHS[m.toLowerCase()] || m
  );
}

function formatCycleSubtitle(card) {
  if (!card) return '';
  const bp = card.billingPeriod ? String(card.billingPeriod).trim() : '';
  const raw = (bp && bp !== 'Monthly Cycle' && bp !== 'Ready for Onboarding')
    ? bp
    : (card.monthLabel || card.billingMonth || '');
  return formatBillingPeriodLabel(raw, card.billingMonth);
}

function formatDisplayDate(val) {
  if (!val) return '';
  const s = String(val).trim();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const mIdx = parseInt(dmy[2], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) return `${dmy[1].padStart(2, '0')} ${months[mIdx]} ${dmy[3]}`;
  }
  const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) {
    const mIdx = parseInt(ymd[2], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) return `${ymd[3].padStart(2, '0')} ${months[mIdx]} ${ymd[1]}`;
  }
  return formatCompactMonth(s);
}

function getDaysFromToday(val) {
  if (!val) return null;
  const s = String(val).trim();
  if (/today/i.test(s)) return 0;
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  let y;
  let m;
  let d;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const ymd = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  const named = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (dmy) {
    d = parseInt(dmy[1], 10);
    m = parseInt(dmy[2], 10) - 1;
    y = parseInt(dmy[3], 10);
  } else if (ymd) {
    y = parseInt(ymd[1], 10);
    m = parseInt(ymd[2], 10) - 1;
    d = parseInt(ymd[3], 10);
  } else if (named) {
    d = parseInt(named[1], 10);
    m = months.indexOf(named[2].slice(0, 3).toLowerCase());
    y = parseInt(named[3], 10);
  } else {
    return null;
  }
  if (m < 0 || m > 11 || Number.isNaN(d) || Number.isNaN(y)) return null;
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetMid = new Date(y, m, d);
  return Math.round((targetMid.getTime() - todayMid.getTime()) / (1000 * 60 * 60 * 24));
}

function formatShortDayMonth(val) {
  const formatted = formatDisplayDate(val);
  if (!formatted) return '';
  return formatted.replace(/\s+\d{4}$/, '').trim();
}

function getCardSortKey(card) {
  const short = card.monthShort || (card.monthLabel ? card.monthLabel.slice(0, 3).toUpperCase() : '');
  const mIdx = MONTH_ORDER[short] || 0;
  const label = `${card.billingPeriod || ''} ${card.monthLabel || ''}`;
  let year = 2026;
  const years = label.match(/20\d\d/g);
  if (years && years.length > 0) year = parseInt(years[years.length - 1], 10);
  return year * 100 + mIdx;
}

function getVisibleTimelineCards(rawCards) {
  const deduplicatedCards = (rawCards || []).filter((card, idx, arr) => {
    const isActionable = card.cardState === 'READING_REQUIRED' || card.cardState === 'OPEN_BILLING';
    if (isActionable) return true;

    const cardKey = getCardSortKey(card);
    const hasActiveConflict = arr.some((other) => {
      if (other.cardState !== 'READING_REQUIRED' && other.cardState !== 'OPEN_BILLING') return false;
      return cardKey > 0 && cardKey === getCardSortKey(other);
    });

    if (hasActiveConflict && (!card.receiptNumber || card.amount === 0 || String(card.id).startsWith('bill_HIST-') || String(card.invoiceNumber).startsWith('HIST-'))) {
      return false;
    }
    return true;
  });

  return [...deduplicatedCards].sort((a, b) => getCardSortKey(a) - getCardSortKey(b));
}

function getPaymentMonthKey(paymentDate) {
  if (!paymentDate) return null;
  const value = String(paymentDate).trim();
  let year;
  let month;

  const isoDate = value.match(/^(\d{4})-(\d{1,2})-\d{1,2}$/);
  const numericDate = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const namedDate = value.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);

  if (isoDate) {
    year = Number(isoDate[1]);
    month = Number(isoDate[2]);
  } else if (numericDate) {
    year = Number(numericDate[3]);
    month = Number(numericDate[2]);
  } else if (namedDate) {
    year = Number(namedDate[3]);
    month = MONTH_ORDER[namedDate[2].slice(0, 3).toUpperCase()];
  }

  return year && month >= 1 && month <= 12 ? year * 100 + month : null;
}

function isPaidForMonth(card, monthKey) {
  return card.cardState === 'PAID' && getPaymentMonthKey(card.paymentDate) === monthKey;
}

function getInitialCardIndex(cards, activeFilter, currentMonthKey) {
  if (activeFilter === 'PAID') {
    const lastPaidIdx = cards
      .map((card) => (isPaidForMonth(card, currentMonthKey) ? 'PAID' : null))
      .lastIndexOf('PAID');
    if (lastPaidIdx >= 0) return lastPaidIdx;
  }

  const currentCard = cards.find((c) => c.isCurrent);
  if (currentCard) {
    const idx = cards.indexOf(currentCard);
    if (currentCard.cardState === 'PAID' && getCardSortKey(currentCard) < currentMonthKey) {
      const currentMonthIdx = cards.findIndex((card) => getCardSortKey(card) === currentMonthKey);
      if (currentMonthIdx >= 0) return currentMonthIdx;
    }
    if (idx >= 0) return idx;
  }

  const pendingIdx = cards.findIndex((c) => c.cardState === 'PENDING' || c.cardState === 'ROLLED_PENDING');
  if (pendingIdx >= 0) return pendingIdx;

  const actionIdx = cards.findIndex(
    (c) => c.cardState === 'READING_REQUIRED' || c.cardState === 'OPEN_BILLING'
  );
  if (actionIdx >= 0) return actionIdx;

  const lastPaidIdx = cards.map((c) => c.cardState).lastIndexOf('PAID');
  if (lastPaidIdx >= 0) return lastPaidIdx;

  return 0;
}

function RoomTimelineRow({ room, onAction, navigate, activeFilter, currentMonthKey }) {
  const cards = useMemo(() => getVisibleTimelineCards(room.timeline), [room.timeline]);

  const containerRef = useRef(null);
  const programmaticTargetRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const scrollEndHandlerRef = useRef(null);

  const [activeIdx, setActiveIdx] = useState(() => getInitialCardIndex(cards, activeFilter, currentMonthKey));

  const getCardScrollLeft = (container, idx) => {
    const targetEl = container?.children?.[idx];
    if (!container || !targetEl) return 0;
    return Math.max(
      0,
      Math.round(
        targetEl.getBoundingClientRect().left -
          container.getBoundingClientRect().left +
          container.scrollLeft
      )
    );
  };

  const clearPendingScroll = () => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
    if (scrollEndHandlerRef.current && containerRef.current) {
      containerRef.current.removeEventListener('scrollend', scrollEndHandlerRef.current);
      scrollEndHandlerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingScroll();
  }, []);

  // Center on current card on mount or when cards change
  useEffect(() => {
    const targetIdx = getInitialCardIndex(cards, activeFilter, currentMonthKey);
    const container = containerRef.current;
    if (container && targetIdx >= 0 && container.children[targetIdx]) {
      requestAnimationFrame(() => {
        if (!containerRef.current) return;
        const left = getCardScrollLeft(containerRef.current, targetIdx);
        containerRef.current.scrollTo({ left, behavior: 'auto' });
        setActiveIdx(targetIdx);
      });
    }
  }, [activeFilter, cards, currentMonthKey, room.roomNumber]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    if (programmaticTargetRef.current !== null) return;

    const scrollLeft = container.scrollLeft;
    const cardWidth = container.clientWidth;
    if (cardWidth <= 0) return;

    const newIdx = Math.round(scrollLeft / (cardWidth + 12));
    if (newIdx >= 0 && newIdx < cards.length && newIdx !== activeIdx) {
      setActiveIdx(newIdx);
    }
  };

  const scrollToCard = (idx) => {
    const container = containerRef.current;
    if (!container || !container.children[idx]) return;

    clearPendingScroll();

    const targetLeft = getCardScrollLeft(container, idx);
    setActiveIdx(idx);

    if (Math.abs(container.scrollLeft - targetLeft) < 2) {
      programmaticTargetRef.current = null;
      container.style.scrollSnapType = 'x mandatory';
      return;
    }

    programmaticTargetRef.current = idx;

    // Pause mandatory snap briefly so smooth scroll finishes directly on target without bouncing back
    container.style.scrollSnapType = 'none';
    container.scrollTo({
      left: targetLeft,
      behavior: 'smooth',
    });

    const finalizeScroll = () => {
      clearPendingScroll();
      if (containerRef.current) {
        containerRef.current.style.scrollSnapType = 'x mandatory';
      }
      programmaticTargetRef.current = null;
    };

    if ('onscrollend' in container) {
      scrollEndHandlerRef.current = finalizeScroll;
      container.addEventListener('scrollend', finalizeScroll, { once: true });
    }
    scrollTimerRef.current = setTimeout(finalizeScroll, 450);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0, height: '100%' }}>
      {/* Section Title Header with clickable Month pills */}
      <div
        style={{
          fontSize: '13px',
          fontWeight: 800,
          color: '#1E293B',
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 2px',
        }}
      >
        <span>ROOM {room.roomNumber}</span>
        {cards.length > 1 && (() => {
          const maxVisible = 3;
          let startIdx = 0;
          if (cards.length > maxVisible) {
            startIdx = activeIdx - 1;
            if (startIdx < 0) startIdx = 0;
            if (startIdx + maxVisible > cards.length) {
              startIdx = cards.length - maxVisible;
            }
          }
          const visibleCards = cards.length > maxVisible
            ? cards.slice(startIdx, startIdx + maxVisible).map((c, offset) => ({
                card: c,
                originalIndex: startIdx + offset,
              }))
            : cards.map((c, i) => ({ card: c, originalIndex: i }));

          const hasEarlier = cards.length > maxVisible && startIdx > 0;
          const hasLater = cards.length > maxVisible && startIdx + maxVisible < cards.length;

          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#94A3B8', textTransform: 'none', letterSpacing: 'normal', marginRight: '2px' }}>
                Swipe:
              </span>

              {hasEarlier && (
                <button
                  type="button"
                  onClick={() => scrollToCard(Math.max(0, activeIdx - 1))}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '0 2px',
                    color: '#94A3B8',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'color 0.15s ease',
                  }}
                  title="Previous month"
                >
                  <AppIcon name="chevronLeft" size={14} strokeWidth={2.2} />
                </button>
              )}

              {visibleCards.map(({ card: c, originalIndex: i }) => {
                const isSelected = i === activeIdx;
                const shortLabel = c.monthShort || (c.monthLabel ? c.monthLabel.slice(0, 3).toUpperCase() : `M${i + 1}`);
                return (
                  <button
                    key={c.id || i}
                    type="button"
                    onClick={() => scrollToCard(i)}
                    style={{
                      border: isSelected ? '1px solid #0F172A' : '1px solid #E2E8F0',
                      backgroundColor: isSelected ? '#0F172A' : '#F8FAFC',
                      color: isSelected ? '#FFFFFF' : '#64748B',
                      borderRadius: '9999px',
                      padding: '2px 8px',
                      fontSize: '10.5px',
                      fontWeight: isSelected ? 800 : 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      lineHeight: '1.2',
                    }}
                    title={c.monthLabel || shortLabel}
                  >
                    <span>{shortLabel}</span>
                    {c.isCurrent && !isSelected && (
                      <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#2563EB' }} />
                    )}
                  </button>
                );
              })}

              {hasLater && (
                <button
                  type="button"
                  onClick={() => scrollToCard(Math.min(cards.length - 1, activeIdx + 1))}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '0 2px',
                    color: '#94A3B8',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'color 0.15s ease',
                  }}
                  title="Next month"
                >
                  <AppIcon name="chevronRight" size={14} strokeWidth={2.2} />
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Horizontal Timeline Scroll Row */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'stretch',
          flex: 1,
          gap: '12px',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: '2px',
        }}
      >
        {cards.map((card, cardIdx) => {
          const isPaid = card.cardState === 'PAID';
          const isMeterReq = card.cardState === 'READING_REQUIRED';
          const isLocked = card.cardState === 'LOCKED';
          const isRolledOnly = card.cardState === 'ROLLED_PENDING';
          const isPending = card.cardState === 'PENDING' || isRolledOnly;
          const isCarriedPending = isRolledOnly || (card.cardState === 'PENDING' && Boolean(card.isCarriedForward));
          const isVacant = card.cardState === 'VACANT';
          const isOpenBilling = card.cardState === 'OPEN_BILLING';

          return (
            <div
              key={card.id || card.monthKey || `${room.roomNumber}-${card.monthLabel || cardIdx}`}
              style={{
                width: '100%',
                minWidth: '100%',
                maxWidth: '100%',
                scrollSnapAlign: 'start',
                flexShrink: 0,
                backgroundColor: '#FFFFFF',
                border: isRolledOnly ? '1px solid #FDE68A' : isPending ? '1px solid #FECACA' : '1px solid #E2E8F0',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                boxShadow: 'var(--shadow-subtle)',
                boxSizing: 'border-box',
              }}
            >
              {isPaid && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          backgroundColor: '#DCFCE7',
                          color: '#16A34A',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '14px',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {card.tenantInitials || room.tenantInitials || (card.tenantName ? card.tenantName.charAt(0).toUpperCase() : 'G')}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                          {card.tenantName || room.tenantName || 'Tenant'}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#64748B',
                            fontWeight: 500,
                            marginTop: '2px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {card.floor || room.floor || '1st Floor'}
                          {formatCycleSubtitle(card) ? ` • ${formatCycleSubtitle(card)}` : ''}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        backgroundColor: '#DCFCE7',
                        color: '#166534',
                        borderRadius: '9999px',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 800,
                        letterSpacing: '0.02em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      <AppIcon name="check" size={12} strokeWidth={2.6} />
                      <span>PAID</span>
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>
                        {card.powerUnits != null && card.powerUnits > 0
                          ? `Rent + Elec (${Math.round(card.powerUnits)} units)`
                          : 'Monthly Rent'}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600, marginTop: '3px' }}>
                        {card.paymentDate === 'Diary Settled' || !card.paymentDate || card.paymentDate === 'Pending'
                          ? 'Paid: Diary Record'
                          : `Paid: ${formatDisplayDate(card.paymentDate) || card.paymentDate}`}
                      </div>
                    </div>

                    <div className="tabular-nums" style={{ fontSize: '23px', fontWeight: 900, color: '#16A34A', letterSpacing: '-0.02em', whiteSpace: 'nowrap', flexShrink: 0, lineHeight: 1.05 }}>
                      ₹{Number(card.amount || 1100).toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Standardized Dashed Notice Box */}
                  <div
                    style={{
                      border: '1px dashed #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      color: '#475569',
                      lineHeight: '1.35',
                    }}
                  >
                    <AppIcon name="paid" size={16} color="#16A34A" style={{ flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      {card.paymentDate === 'Diary Settled' || String(card.invoiceNumber || '').startsWith('HIST-')
                        ? 'Settled in physical diary • Verified'
                        : card.isCarriedForwardPaid || card.paidViaLabel
                          ? `${card.paidViaLabel || `Settled with ${formatCompactMonth(card.paidViaLabel)} bill`} • Verified`
                          : Number(card.closingAdvance || 0) > 0
                            ? `Payment verified • ₹${Number(card.closingAdvance).toLocaleString('en-IN')} Advance carried forward`
                            : 'Payment verified • Settled in full'}
                    </span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => onAction(card, room)}
                      style={{
                        width: '100%',
                        height: '42px',
                        borderRadius: '10px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        color: 'var(--color-interactive)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                      }}
                    >
                      <AppIcon name="invoice" size={16} color="var(--color-interactive)" />
                      <span>View Receipt</span>
                    </button>
                  </div>
                </>
              )}

              {(isLocked || isMeterReq || isOpenBilling) && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          backgroundColor: '#EFF6FF',
                          color: '#2563EB',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '14px',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {card.tenantInitials || room.tenantInitials || (card.tenantName ? card.tenantName.charAt(0).toUpperCase() : 'T')}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                          {card.tenantName || room.tenantName || 'Tenant'}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#64748B',
                            fontWeight: 500,
                            marginTop: '2px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {card.floor || room.floor || 'Ground'}
                          {formatCycleSubtitle(card) ? ` • ${formatCycleSubtitle(card)}` : ''}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        backgroundColor: !isLocked && String(card.statusBadge || '').toLowerCase().includes('overdue')
                          ? '#FEE2E2'
                          : isMeterReq
                          ? '#EFF6FF'
                          : isLocked
                          ? '#F1F5F9'
                          : '#EFF6FF',
                        color: !isLocked && String(card.statusBadge || '').toLowerCase().includes('overdue')
                          ? '#DC2626'
                          : isMeterReq
                          ? '#1D4ED8'
                          : isLocked
                          ? '#64748B'
                          : '#2563EB',
                        border: !isLocked && String(card.statusBadge || '').toLowerCase().includes('overdue')
                          ? 'none'
                          : isMeterReq
                          ? '1px solid #BFDBFE'
                          : 'none',
                        borderRadius: '9999px',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 800,
                        letterSpacing: '0.02em',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {isLocked
                        ? 'Upcoming'
                        : isMeterReq
                          ? (String(card.statusBadge || '').toLowerCase().includes('overdue') ? 'Overdue' : 'Meter Due')
                          : 'Ready'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '12px', color: Number(card.carriedForwardAmount || 0) > 0 ? '#DC2626' : (Number(card.carriedAdvanceAmount || 0) > 0 ? '#15803D' : '#334155'), fontWeight: 600 }}>
                        {Number(card.carriedForwardAmount || 0) > 0
                          ? `Rent + ₹${Number(card.carriedForwardAmount).toLocaleString('en-IN')} Prev Due`
                          : Number(card.carriedAdvanceAmount || 0) > 0
                            ? `Rent - ₹${Number(card.carriedAdvanceAmount).toLocaleString('en-IN')} Prev Advance`
                            : 'Monthly Rent'}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600, marginTop: '3px' }}>
                        {isLocked
                          ? `Next: ${formatDisplayDate(card.dueDate || card.nextBillDate || '09 Dec 2026')} • in ${card.daysUntilDue || card.daysRemaining || 21}d`
                          : `Due: ${formatDisplayDate(card.dueDate || card.nextBillDate || '06 Nov 2026')}`}
                      </div>
                    </div>

                    <div className="tabular-nums" style={{ fontSize: '23px', fontWeight: 900, color: '#0F172A', whiteSpace: 'nowrap', flexShrink: 0, lineHeight: 1.05 }}>
                      ₹{Number(card.amount || room.monthlyRent || 1000).toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Standardized Dashed Notice Box */}
                  {(() => {
                    const dueDiff = getDaysFromToday(card.dueDate || card.nextBillDate);
                    const isOverdueCard = !isLocked && ((dueDiff !== null && dueDiff < 0) || String(card.statusBadge || '').toLowerCase().includes('overdue'));
                    const lateDays = dueDiff !== null && dueDiff < 0 ? Math.abs(dueDiff) : null;
                    const shortEnd = formatShortDayMonth(card.dueDate || card.nextBillDate);
                    const lastKwh = card.lastReading !== undefined && card.lastReading !== null ? card.lastReading : (card.lastRecorded || 10);

                    return (
                      <div
                        style={{
                          border: isOverdueCard ? '1px dashed #FECACA' : '1px dashed #CBD5E1',
                          backgroundColor: isOverdueCard ? '#FEF2F2' : '#F8FAFC',
                          borderRadius: '10px',
                          padding: '9px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '12px',
                          color: isOverdueCard ? '#991B1B' : '#475569',
                          lineHeight: '1.35',
                        }}
                      >
                        {isLocked ? (
                          <>
                            <AppIcon name="lock" size={16} color="#94A3B8" style={{ flexShrink: 0 }} />
                            <span style={{ flex: 1, minWidth: 0 }}>
                              Opens {card.windowOpenDate || 'soon'} (5 days early)
                            </span>
                          </>
                        ) : isMeterReq ? (
                          <>
                            {isOverdueCard
                              ? <AppIcon name="overdue" size={16} color="#DC2626" style={{ flexShrink: 0 }} />
                              : <AppIcon name="pendingAction" size={16} color="#64748B" style={{ flexShrink: 0 }} />}
                            <span style={{ flex: 1, minWidth: 0 }}>
                              {isOverdueCard
                                ? (lateDays !== null
                                  ? `Bill ${lateDays} ${lateDays === 1 ? 'day' : 'days'} late • Generate now (Last: ${lastKwh} kWh)`
                                  : `Bill overdue • Generate now (Last: ${lastKwh} kWh)`)
                                : dueDiff === 0
                                  ? `Month ends today • Enter reading (Last: ${lastKwh} kWh)`
                                  : (dueDiff !== null && dueDiff > 0)
                                    ? `Month ends ${shortEnd || 'soon'} (${dueDiff}d left) • Generate early (Last: ${lastKwh} kWh)`
                                    : `Enter meter reading • Last: ${lastKwh} kWh`}
                            </span>
                          </>
                        ) : (
                          <>
                            {isOverdueCard
                              ? <AppIcon name="overdue" size={16} color="#DC2626" style={{ flexShrink: 0 }} />
                              : <AppIcon name="electricity" size={16} color="#2563EB" style={{ flexShrink: 0 }} />}
                            <span style={{ flex: 1, minWidth: 0 }}>
                              {isOverdueCard
                                ? (lateDays !== null
                                  ? `Bill ${lateDays} ${lateDays === 1 ? 'day' : 'days'} late • Generate bill now`
                                  : 'Bill overdue • Generate bill now')
                                : dueDiff === 0
                                  ? 'Month ends today • Ready to generate bill'
                                  : (dueDiff !== null && dueDiff > 0)
                                    ? `Month ends ${shortEnd || 'soon'} (${dueDiff}d left) • Ready to generate early`
                                    : 'Window open • Ready to generate bill'}
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })()}

                  <div>
                    {isLocked ? (
                      <button
                        type="button"
                        disabled={true}
                        style={{
                          width: '100%',
                          height: '42px',
                          borderRadius: '10px',
                          backgroundColor: '#F1F5F9',
                          color: '#94A3B8',
                          border: '1px solid #E2E8F0',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'not-allowed',
                        }}
                      >
                        <AppIcon name="lock" size={16} color="#94A3B8" />
                        <span>Generate Bill Now (Locked • in {card.daysUntilDue || card.daysRemaining || 21} days)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAction(card, room)}
                        style={{
                          width: '100%',
                          height: '42px',
                          borderRadius: '10px',
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.15)',
                        }}
                      >
                        <AppIcon name="electricity" size={16} color="#FFFFFF" />
                        <span>Generate Bill Now</span>
                      </button>
                    )}
                  </div>
                </>
              )}

              {isPending && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          backgroundColor: isRolledOnly ? '#FEF3C7' : '#FEE2E2',
                          color: isRolledOnly ? '#D97706' : '#DC2626',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '14px',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {card.tenantInitials || room.tenantInitials || 'TN'}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                          {card.tenantName || room.tenantName}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#64748B',
                            fontWeight: 500,
                            marginTop: '2px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {card.floor || room.floor || 'Ground'}
                          {formatCycleSubtitle(card) ? ` • ${formatCycleSubtitle(card)}` : ''}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        backgroundColor: '#FEE2E2',
                        color: '#DC2626',
                        borderRadius: '9999px',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 800,
                        letterSpacing: '0.02em',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {isRolledOnly ? 'Pending' : (card.statusBadge || 'Due')}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>
                        {isRolledOnly
                          ? `Unpaid ${card.monthShort || 'Past Month'} Balance`
                          : (card.powerUnits != null && card.powerUnits > 0
                            ? `Rent + Elec (${Math.round(card.powerUnits)} units)`
                            : 'Monthly Rent')}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#DC2626', fontWeight: 600, marginTop: '3px' }}>
                        {isRolledOnly
                          ? `Added to ${formatCompactMonth(card.carriedToLabel) || 'Next'} Bill`
                          : isCarriedPending
                            ? `Due: ${formatDisplayDate(card.dueDate) || 'Today'} • In ${formatCompactMonth(card.carriedToLabel) || 'Next'} Bill`
                            : `Due: ${formatDisplayDate(card.dueDate) || 'Today'}`}
                      </div>
                    </div>

                    <div className="tabular-nums" style={{ fontSize: '23px', fontWeight: 900, color: '#DC2626', letterSpacing: '-0.02em', whiteSpace: 'nowrap', flexShrink: 0, lineHeight: 1.05 }}>
                      ₹{Number(card.amount || 0).toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Standardized Dashed Notice Box */}
                  <div
                    style={{
                      border: '1px dashed #FECACA',
                      backgroundColor: '#FEF2F2',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      color: '#991B1B',
                      lineHeight: '1.35',
                    }}
                  >
                    <AppIcon name="overdue" size={16} color="#DC2626" style={{ flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      {isRolledOnly
                        ? (card.noticeText || `${card.monthShort || 'Prev'} rent ₹${Number(card.amount || 0).toLocaleString('en-IN')} carried to ${formatCompactMonth(card.carriedToLabel)} bill`)
                        : isCarriedPending
                          ? `Combined in ${formatCompactMonth(card.carriedToLabel)} bill`
                          : (() => {
                              const pendingDiff = getDaysFromToday(card.dueDate);
                              if (pendingDiff !== null && pendingDiff < 0) {
                                const late = Math.abs(pendingDiff);
                                return `Payment ${late} ${late === 1 ? 'day' : 'days'} late • Collect via UPI or Cash`;
                              }
                              if (pendingDiff === 0) {
                                return 'Payment due today • Collect via UPI or Cash';
                              }
                              if (pendingDiff !== null && pendingDiff > 0) {
                                return `Due in ${pendingDiff} ${pendingDiff === 1 ? 'day' : 'days'} • Collect via UPI or Cash`;
                              }
                              return 'Payment pending • Collect via UPI or Cash';
                            })()}
                    </span>
                  </div>

                  {isRolledOnly ? (
                    <button
                      type="button"
                      onClick={() => {
                        const targetIdx = cards.findIndex((c) => c.monthLabel === card.carriedToLabel);
                        if (targetIdx >= 0) scrollToCard(targetIdx);
                      }}
                      style={{
                        width: '100%',
                        height: '42px',
                        borderRadius: '10px',
                        backgroundColor: '#FEF2F2',
                        border: '1px solid #FECACA',
                        color: '#DC2626',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      <span>Open {formatCompactMonth(card.carriedToLabel) || 'Next'} Bill</span>
                      <AppIcon name="chevronRight" size={16} color="#DC2626" />
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => onAction(card, room)}
                        style={{
                          flex: 1,
                          height: '42px',
                          borderRadius: '10px',
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        <AppIcon name="paymentWallet" size={16} color="#FFFFFF" />
                        <span>{isCarriedPending ? (card.actionText || 'Pay Combined Bill') : 'Record Payment'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/bills/receipt?invoiceNumber=${encodeURIComponent(card.invoiceNumber)}`)}
                        style={{
                          flex: 1,
                          height: '42px',
                          borderRadius: '10px',
                          backgroundColor: '#EFF6FF',
                          border: '1px solid #DBEAFE',
                          color: 'var(--color-interactive)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                          cursor: 'pointer',
                        }}
                      >
                        <AppIcon name="eye" size={16} color="#2563EB" />
                        <span>View Bill</span>
                      </button>
                    </div>
                  )}
                </>
              )}

              {isVacant && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <IconTile name="vacant" tone="warning" boxSize={38} iconSize={18} radius={19} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', lineHeight: 1.25 }}>
                          Room {room.roomNumber}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 500, marginTop: '2px' }}>
                          {room.floor || 'Ground'} • Available Unit
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        backgroundColor: '#FEF3C7',
                        color: '#B45309',
                        border: '1px solid #FDE68A',
                        borderRadius: '9999px',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 800,
                        letterSpacing: '0.02em',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      VACANT
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>
                        Monthly Rent
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600, marginTop: '3px' }}>
                        Available now • No tenant
                      </div>
                    </div>

                    <div className="tabular-nums" style={{ fontSize: '23px', fontWeight: 900, color: '#0F172A', whiteSpace: 'nowrap', flexShrink: 0, lineHeight: 1.05 }}>
                      ₹{Number(card.amount || room.monthlyRent || 0).toLocaleString('en-IN')}
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>/mo</span>
                    </div>
                  </div>

                  {/* Standardized Dashed Notice Box */}
                  <div
                    style={{
                      border: '1px dashed #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      color: '#475569',
                      lineHeight: '1.35',
                    }}
                  >
                    <AppIcon name="vacant" size={16} color="#64748B" style={{ flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      Vacant unit • Onboard tenant to start billing
                    </span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => onAction(card, room)}
                      style={{
                        width: '100%',
                        height: '42px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--color-interactive)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(37, 99, 235, 0.2)',
                      }}
                    >
                      <AppIcon name="add" size={16} color="#FFFFFF" />
                      <span>Onboard Tenant</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function BillsDashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { propertyName, owner } = usePropertySetup();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [billsData, setBillsData] = useState(null);

  const initialFilter = (searchParams.get('filter') || 'ALL').toUpperCase();
  const [activeFilter, setActiveFilter] = useState(
    ['ALL', 'PENDING', 'PAID', 'METER'].includes(initialFilter) ? initialFilter : 'ALL'
  ); // 'ALL' | 'PENDING' | 'PAID' | 'METER'
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('ALL'); // 'ALL' | 'LIVE' | 'DIARY'
  const [ledgerRoomFilter, setLedgerRoomFilter] = useState('ALL');
  const [showAllLedger, setShowAllLedger] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  useEffect(() => {
    let isMounted = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const data = await billingAPI.getBillsDashboard();
        if (!isMounted) return;
        setBillsData(data);
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to load bills dashboard:', err);
        setError(err.message || 'Failed to load billing dashboard.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading && window.location.hash === '#ledger') {
      const el = document.getElementById('ledger');
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      }
    }
  }, [loading]);

  // Safe accessor defaults
  const summaryCounts = billsData?.summaryCounts || { total: 0, occupied: 0, vacant: 0, generated: 0, pending: 0, paid: 0, meterRequired: 0, settled: 0 };
  const financials = billsData?.financials || { targetRent: 0, collected: 0, outstanding: 0 };
  const roomSettlementRate = Number(billsData?.collectionRate ?? 0);
  const amountCollectionRate = Number(billsData?.amountCollectionRate ?? billsData?.collectionRate ?? 0);
  const statusTrack = billsData?.statusTrack || 'All Settled';
  const cycleMonth = billsData?.cycleMonth || 'Dec 2026';
  const cycleLabel = billsData?.cycleLabel || 'Billing Overview';
  const rooms = billsData?.rooms || billsData?.roomTimelines || [];
  const occupiedCount = summaryCounts.occupied ?? rooms.filter((r) => !!r.tenant).length;
  const currentMonthKey = getCardSortKey({ monthLabel: cycleMonth });

  // Filter rooms based on activeFilter
  const pendingRoomsFilterCount = rooms.filter((r) =>
    r.timeline?.some((c) => c.cardState === 'PENDING' || c.cardState === 'ROLLED_PENDING' || c.statusBadge?.toLowerCase().includes('due'))
  ).length;
  const paidRoomsFilterCount = rooms.filter((r) =>
    getVisibleTimelineCards(r.timeline).some((c) => isPaidForMonth(c, currentMonthKey))
  ).length;
  const meterRoomsFilterCount = rooms.filter((r) =>
    r.timeline?.some((c) => c.cardState === 'READING_REQUIRED' || c.cardState === 'OPEN_BILLING')
  ).length;

  const filteredRooms = rooms.filter((r) => {
    if (activeFilter === 'ALL') return true;
    if (activeFilter === 'PENDING') {
      return r.timeline?.some((c) => c.cardState === 'PENDING' || c.cardState === 'ROLLED_PENDING' || c.statusBadge?.toLowerCase().includes('due'));
    }
    if (activeFilter === 'PAID') {
      return getVisibleTimelineCards(r.timeline).some((c) => isPaidForMonth(c, currentMonthKey));
    }
    if (activeFilter === 'METER') {
      return r.timeline?.some((c) => c.cardState === 'READING_REQUIRED' || c.cardState === 'OPEN_BILLING');
    }
    return true;
  });

  // Helper to handle card primary action
  const handleCardAction = (card, room) => {
    if (card.cardState === 'PAID') {
      if (card.receiptNumber) {
        navigate(`/payments/success?receiptNumber=${encodeURIComponent(card.receiptNumber)}`);
      } else if (card.invoiceNumber) {
        navigate(`/bills/receipt?invoiceNumber=${encodeURIComponent(card.invoiceNumber)}`);
      }
    } else if (card.cardState === 'PENDING') {
      if (card.invoiceNumber) {
        navigate(`/payments/record?invoiceNumber=${encodeURIComponent(card.invoiceNumber)}`);
      }
    } else if (card.cardState === 'READING_REQUIRED' || card.cardState === 'OPEN_BILLING' || card.cardState === 'LOCKED') {
      if (card.tenantId) {
        navigate(`/bills/create?tenantId=${encodeURIComponent(card.tenantId)}`);
      } else {
        navigate('/bills/create');
      }
    } else if (card.cardState === 'VACANT') {
      navigate(`/tenants/new?room=${encodeURIComponent(room.roomNumber)}`);
    }
  };

  return (
    <div className="app-viewport">
      <div className="app-shell dashboard-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Floating Toast Notification */}
        {toastMessage && (
          <div
            style={{
              position: 'fixed',
              top: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 100,
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              padding: '10px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 600,
              boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AppIcon name="paid" size={18} color="#4ADE80" />
            <span>{toastMessage}</span>
          </div>
        )}

        <PropertyHeader
          propertyName={billsData?.propertyName || propertyName || 'Property'}
          ownerName={owner?.fullName}
          showContextStrip={false}
          onSwitchProperty={() => navigate('/properties/select')}
          onOpenSettings={() => navigate('/more')}
          onNavigate={(path) => navigate(path)}
        />

        {/* Content Body */}
        <div className="app-content" style={{ padding: '16px', gap: '16px', flex: 1, paddingBottom: '96px' }}>
          {loading ? (
            <VasatiqLoadingState message="Loading room-wise billing timelines..." />
          ) : error && !billsData ? (
            <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '16px', padding: '24px 16px', textAlign: 'center' }}>
              <AppIcon name="overdue" size={32} color="#DC2626" style={{ margin: '0 auto 8px auto' }} />
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#991B1B' }}>{error}</div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
                style={{ marginTop: '16px', fontSize: '13.5px' }}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* Page Title & Action Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '2px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text-main)' }}>
                      Bills
                    </h1>
                    <span
                      style={{
                        backgroundColor: '#EFF6FF',
                        color: 'var(--color-interactive)',
                        border: '1px solid #DBEAFE',
                        borderRadius: '9999px',
                        padding: '2px 8px',
                        fontSize: '11px',
                        fontWeight: 800,
                      }}
                    >
                      {cycleMonth}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '3px' }}>
                    {billsData?.propertyName || propertyName || 'Property'} • {cycleLabel}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => navigate('/bills/create')}
                    style={{
                      backgroundColor: 'var(--color-interactive)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '8px 12px',
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(29, 78, 216, 0.25)',
                    }}
                  >
                    <AppIcon name="invoice" size={16} color="#FFFFFF" />
                    <span>Generate Bill</span>
                  </button>
                </div>
              </div>

              {/* Collection Rate & Bills Summary Card (Refined Bills UX) */}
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
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#64748B', letterSpacing: '0.05em' }}>
                    AMOUNT COLLECTION RATE
                  </span>
                  <span
                    style={{
                      backgroundColor: financials.outstanding > 0 ? '#FEF3C7' : (amountCollectionRate >= 70 ? '#DCFCE7' : '#EFF6FF'),
                      color: financials.outstanding > 0 ? '#92400E' : (amountCollectionRate >= 70 ? '#166534' : 'var(--color-interactive)'),
                      border: `1px solid ${financials.outstanding > 0 ? '#FDE68A' : (amountCollectionRate >= 70 ? '#BBF7D0' : '#DBEAFE')}`,
                      borderRadius: '9999px',
                      padding: '2px 9px',
                      fontSize: '11px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <AppIcon name="financialActivity" size={14} color={financials.outstanding > 0 ? '#92400E' : (amountCollectionRate >= 70 ? '#166534' : '#2563EB')} />
                    <span>{statusTrack}</span>
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                  <div className="tabular-nums" style={{ fontSize: '26px', fontWeight: 900, color: '#0F172A', lineHeight: 1.05, letterSpacing: '-0.02em' }}>
                    {amountCollectionRate.toFixed(1)}%
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>
                    ₹{Number(financials.collected || 0).toLocaleString('en-IN')} of ₹{Number(financials.totalBilled || 0).toLocaleString('en-IN')} billed (all bills)
                  </span>
                </div>

                {/* Progress bar */}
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
                      width: `${Math.min(100, Math.max(4, amountCollectionRate))}%`,
                      height: '100%',
                      backgroundColor: amountCollectionRate >= 70 ? '#16A34A' : 'var(--color-interactive)',
                      borderRadius: '9999px',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
                  Room settlement: {summaryCounts.settled ?? 0} of {occupiedCount} occupied rooms ({roomSettlementRate.toFixed(1)}%) · no pending bill or meter due
                </div>

                {/* 4 Clean Clickable Stat Columns */}
                <div
                  style={{
                    backgroundColor: '#F8FAFC',
                    borderRadius: '12px',
                    padding: '10px 8px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                    gap: '4px',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <div onClick={() => setActiveFilter('ALL')} style={{ textAlign: 'center', cursor: 'pointer' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Rooms</div>
                    <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                      {rooms.length}
                    </div>
                  </div>

                  <div onClick={() => setActiveFilter('METER')} style={{ textAlign: 'center', cursor: 'pointer', borderLeft: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Meter Due</div>
                    <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: meterRoomsFilterCount > 0 ? '#1D4ED8' : '#0F172A', marginTop: '2px' }}>
                      {meterRoomsFilterCount}
                    </div>
                  </div>

                  <div onClick={() => setActiveFilter('PENDING')} style={{ textAlign: 'center', cursor: 'pointer', borderLeft: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Pending</div>
                    <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: pendingRoomsFilterCount > 0 ? '#DC2626' : '#0F172A', marginTop: '2px' }}>
                      {pendingRoomsFilterCount}
                    </div>
                  </div>

                  <div onClick={() => setActiveFilter('PAID')} style={{ textAlign: 'center', cursor: 'pointer', borderLeft: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Paid this month</div>
                    <div className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: '#16A34A', marginTop: '2px' }}>
                      {paidRoomsFilterCount}
                    </div>
                  </div>
                </div>

                {/* 3 Sleek Financial Tiles */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      borderRadius: '10px',
                      padding: '9px 10px',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: 600 }}>Target Rent</div>
                    <div className="tabular-nums" style={{ fontSize: '14.5px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                      ₹{Number(financials.targetRent || 0).toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F0FDF4',
                      borderRadius: '10px',
                      padding: '9px 10px',
                      border: '1px solid #BBF7D0',
                    }}
                  >
                    <div style={{ fontSize: '10.5px', color: '#15803D', fontWeight: 600 }}>Collected</div>
                    <div className="tabular-nums" style={{ fontSize: '14.5px', fontWeight: 800, color: '#166534', marginTop: '2px' }}>
                      ₹{Number(financials.collected || 0).toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: financials.outstanding > 0 ? '#FEF2F2' : '#F8FAFC',
                      borderRadius: '10px',
                      padding: '9px 10px',
                      border: financials.outstanding > 0 ? '1px solid #FECACA' : '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ fontSize: '10.5px', color: financials.outstanding > 0 ? '#B91C1C' : '#64748B', fontWeight: 600 }}>
                      Outstanding
                    </div>
                    <div
                      className="tabular-nums"
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 800,
                        color: financials.outstanding > 0 ? '#DC2626' : '#0F172A',
                        marginTop: '2px',
                      }}
                    >
                      ₹{Number(financials.outstanding || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter Tabs Row */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px',
                  alignItems: 'center',
                  paddingBottom: '2px',
                }}
              >
                {[
                  { id: 'ALL', label: `All (${rooms.length})` },
                  { id: 'PENDING', label: `Pending (${pendingRoomsFilterCount})` },
                  { id: 'PAID', label: `Paid (${paidRoomsFilterCount})` },
                  { id: 'METER', label: `Meter Req. (${meterRoomsFilterCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFilter(tab.id)}
                    style={{
                      backgroundColor: activeFilter === tab.id ? 'var(--color-interactive)' : '#FFFFFF',
                      color: activeFilter === tab.id ? '#FFFFFF' : '#475569',
                      border: activeFilter === tab.id ? 'none' : '1px solid var(--color-border)',
                      borderRadius: '9999px',
                      padding: '6px 11px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* SECTION: ROOM-WISE MONTHLY BILLING TIMELINES */}
              {filteredRooms.length > 0 ? (
                <div className="page-cards-grid">
                  {filteredRooms.map((room) => (
                    <RoomTimelineRow
                      key={room.roomId || room.roomNumber}
                      room={room}
                      onAction={handleCardAction}
                      navigate={navigate}
                      activeFilter={activeFilter}
                      currentMonthKey={currentMonthKey}
                    />
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--color-border)',
                    borderRadius: '16px',
                    padding: '36px 16px',
                    textAlign: 'center',
                    boxShadow: 'var(--shadow-subtle)',
                  }}
                >
                  <AppIcon name="invoice" size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto' }} />
                  <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                    No Rooms Found
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '4px' }}>
                    {activeFilter !== 'ALL'
                      ? `No rooms have billing items matching the "${activeFilter}" filter.`
                      : 'Add rooms and onboard tenants to start managing monthly utility bills.'}
                  </div>
                  {activeFilter !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setActiveFilter('ALL')}
                      style={{
                        marginTop: '14px',
                        backgroundColor: '#EFF6FF',
                        border: '1px solid #DBEAFE',
                        color: 'var(--color-interactive)',
                        borderRadius: '8px',
                        padding: '6px 16px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      View All Rooms
                    </button>
                  )}
                </div>
              )}
              {/* SECTION: PAYMENT RECEIVED LEDGER (Grouped by Payment Month & Date) */}
              {(() => {
                const allReceipts = billsData?.recentReceipts || [];
                const isRecDiary = (rec) => Boolean(
                  rec.isDiary ||
                  String(rec.receiptNumber || '').includes('REC-HIST-') ||
                  String(rec.paymentMethod || '').toLowerCase() === 'diary record'
                );

                const ledgerRoomOptions = Array.from(
                  new Set(allReceipts.map((r) => r.roomNumber).filter(Boolean))
                ).sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));

                const filteredByRoom = ledgerRoomFilter === 'ALL'
                  ? allReceipts
                  : allReceipts.filter((r) => String(r.roomNumber) === String(ledgerRoomFilter));

                const liveCount = filteredByRoom.filter((r) => !isRecDiary(r)).length;
                const diaryCount = filteredByRoom.filter((r) => isRecDiary(r)).length;

                const filteredReceipts = filteredByRoom.filter((r) => {
                  if (ledgerTypeFilter === 'LIVE') return !isRecDiary(r);
                  if (ledgerTypeFilter === 'DIARY') return isRecDiary(r);
                  return true;
                });

                const DEFAULT_VISIBLE_LIMIT = 6;
                const hasMoreReceipts = filteredReceipts.length > DEFAULT_VISIBLE_LIMIT;
                const visibleReceipts = showAllLedger
                  ? filteredReceipts
                  : filteredReceipts.slice(0, DEFAULT_VISIBLE_LIMIT);

                const groupedMonths = [];
                const groupMap = new Map();
                visibleReceipts.forEach((rec) => {
                  const groupLabel = rec.monthGroup || 'Payment Records';
                  if (!groupMap.has(groupLabel)) {
                    const entry = { label: groupLabel, items: [], total: 0 };
                    groupMap.set(groupLabel, entry);
                    groupedMonths.push(entry);
                  }
                  const g = groupMap.get(groupLabel);
                  g.items.push(rec);
                  g.total += Number(rec.amount || 0);
                });

                const getDateBadgeParts = (rec) => {
                  if (rec.paymentDay && rec.paymentMonthShort) {
                    return { day: rec.paymentDay, mon: rec.paymentMonthShort };
                  }
                  const raw = String(rec.paymentDate || '').trim();
                  const parts = raw.split(/\s+/);
                  if (parts.length >= 2 && /^\d{1,2}$/.test(parts[0])) {
                    return { day: parts[0].padStart(2, '0'), mon: parts[1].substring(0, 3).toUpperCase() };
                  }
                  return { day: '—', mon: 'DATE' };
                };

                return (
                  <div id="ledger" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <AppIcon name="history" size={16} color="var(--color-interactive)" />
                        <span style={{ fontSize: '12px', fontWeight: 800, color: '#334155', letterSpacing: '0.05em' }}>
                          PAYMENT RECEIVED HISTORY
                        </span>
                      </div>

                      {ledgerRoomOptions.length > 1 && (
                        <select
                          value={ledgerRoomFilter}
                          onChange={(e) => {
                            setLedgerRoomFilter(e.target.value);
                            setShowAllLedger(false);
                          }}
                          aria-label="Filter payment history by room"
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: '#334155',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid var(--color-border)',
                            borderRadius: '8px',
                            padding: '4px 8px',
                            cursor: 'pointer',
                            outline: 'none',
                          }}
                        >
                          <option value="ALL">All Rooms ({allReceipts.length})</option>
                          {ledgerRoomOptions.map((rmNo) => (
                            <option key={rmNo} value={rmNo}>
                              Room {rmNo}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {allReceipts.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        {[
                          { key: 'ALL', label: `All (${filteredByRoom.length})` },
                          { key: 'LIVE', label: `App Bills (${liveCount})` },
                          { key: 'DIARY', label: `Diary (${diaryCount})` },
                        ].map((tab) => {
                          const active = ledgerTypeFilter === tab.key;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => {
                                setLedgerTypeFilter(tab.key);
                                setShowAllLedger(false);
                              }}
                              style={{
                                padding: '5px 11px',
                                borderRadius: '9999px',
                                fontSize: '11.5px',
                                fontWeight: 700,
                                border: active ? '1px solid #0F172A' : '1px solid var(--color-border)',
                                backgroundColor: active ? '#0F172A' : '#FFFFFF',
                                color: active ? '#FFFFFF' : '#475569',
                                cursor: 'pointer',
                              }}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {groupedMonths.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {groupedMonths.map((grp) => (
                          <div
                            key={grp.label}
                            style={{
                              backgroundColor: '#FFFFFF',
                              border: '1px solid var(--color-border)',
                              borderRadius: '14px',
                              overflow: 'hidden',
                              boxShadow: 'var(--shadow-subtle)',
                            }}
                          >
                            {/* Month Group Header */}
                            <div
                              style={{
                                padding: '8px 14px',
                                backgroundColor: '#F8FAFC',
                                borderBottom: '1px solid var(--color-border-subtle)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                              }}
                            >
                              <span style={{ fontSize: '11px', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                                {grp.label}
                              </span>
                              <span className="tabular-nums" style={{ fontSize: '11px', fontWeight: 700, color: '#15803D' }}>
                                {grp.items.length} {grp.items.length === 1 ? 'payment' : 'payments'} • +₹{grp.total.toLocaleString('en-IN')}
                              </span>
                            </div>

                            {grp.items.map((rec, idx) => {
                              const isHistRec = isRecDiary(rec);
                              const { day, mon } = getDateBadgeParts(rec);
                              const periodLabel = formatCycleSubtitle(rec);
                              const canOpenReceipt = Boolean(rec.receiptNumber && !isHistRec);

                              return (
                                <div
                                  key={`${rec.receiptNumber || 'rec'}_${idx}`}
                                  onClick={() => {
                                    if (canOpenReceipt) {
                                      navigate(`/payments/success?receiptNumber=${encodeURIComponent(rec.receiptNumber)}`);
                                    }
                                  }}
                                  style={{
                                    padding: '11px 14px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '12px',
                                    borderBottom: idx < grp.items.length - 1 ? '1px solid var(--color-border-subtle)' : 'none',
                                    cursor: canOpenReceipt ? 'pointer' : 'default',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0, flex: 1 }}>
                                    {/* Clear Date Badge */}
                                    <div
                                      style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '10px',
                                        backgroundColor: isHistRec ? '#F1F5F9' : '#DCFCE7',
                                        border: isHistRec ? '1px solid #E2E8F0' : '1px solid #BBF7D0',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                        lineHeight: 1.05,
                                      }}
                                    >
                                      <span className="tabular-nums" style={{ fontSize: '13.5px', fontWeight: 900, color: isHistRec ? '#334155' : '#15803D' }}>
                                        {day}
                                      </span>
                                      <span style={{ fontSize: '9px', fontWeight: 800, color: isHistRec ? '#64748B' : '#16A34A', letterSpacing: '0.03em' }}>
                                        {mon}
                                      </span>
                                    </div>

                                    <div style={{ minWidth: 0, flex: 1 }}>
                                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--color-text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {rec.tenantName || 'Tenant'}
                                        {rec.roomNumber ? ` • Room ${rec.roomNumber}` : ''}
                                      </div>
                                      <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {rec.paymentDate || 'Recent'} • {rec.paymentMethod || 'Payment'}
                                        {periodLabel ? ` • ${periodLabel}` : ''}
                                      </div>
                                    </div>
                                  </div>

                                  <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                                    <div className="tabular-nums" style={{ fontSize: '14.5px', fontWeight: 800, color: '#16A34A' }}>
                                      +₹{Number(rec.amount || 0).toLocaleString('en-IN')}
                                    </div>
                                    <span
                                      style={{
                                        fontSize: '9.5px',
                                        fontWeight: 800,
                                        color: isHistRec ? '#475569' : '#166534',
                                        backgroundColor: isHistRec ? '#F1F5F9' : '#DCFCE7',
                                        padding: '1px 6px',
                                        borderRadius: '4px',
                                        letterSpacing: '0.03em',
                                      }}
                                    >
                                      {isHistRec ? 'DIARY' : 'PAID'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}

                        {hasMoreReceipts && (
                          <button
                            type="button"
                            onClick={() => setShowAllLedger((prev) => !prev)}
                            style={{
                              width: '100%',
                              padding: '9px 14px',
                              borderRadius: '10px',
                              backgroundColor: '#FFFFFF',
                              border: '1px solid var(--color-border)',
                              color: 'var(--color-interactive)',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              cursor: 'pointer',
                            }}
                          >
                            <span>
                              {showAllLedger
                                ? 'Show Fewer Payments'
                                : `Show All ${filteredReceipts.length} Payments (${filteredReceipts.length - DEFAULT_VISIBLE_LIMIT} older)`}
                            </span>
                            <AppIcon
                              name="chevronDown"
                              size={15}
                              style={{
                                transform: showAllLedger ? 'rotate(180deg)' : 'none',
                                transition: 'transform 0.15s ease',
                              }}
                            />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid var(--color-border)',
                          borderRadius: '14px',
                          padding: '20px 16px',
                          textAlign: 'center',
                          color: '#64748B',
                          fontSize: '12.5px',
                        }}
                      >
                        No payment records found for this filter.
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </div>

        {/* Bottom Navigation */}
        <BottomNav />
      </div>
    </div>
  );
}
