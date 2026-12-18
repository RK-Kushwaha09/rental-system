/**
 * Date utility to calculate the previous 3 completed calendar months.
 * Excludes the current month and returns them in ascending chronological order (oldest -> newest).
 */
export function getPrevious3CompletedMonths(referenceDate = new Date()) {
  return getPastCompletedMonths(3, referenceDate);
}

/**
 * Date utility to calculate past completed calendar months (up to 12).
 * Excludes current month and returns them in ascending chronological order (oldest -> newest).
 */
export function getPastCompletedMonths(count = 12, referenceDate = new Date()) {
  const ref = new Date(referenceDate);
  const months = [];

  for (let offset = count; offset >= 1; offset--) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - offset, 1);
    const year = d.getFullYear();
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');
    const key = `${year}-${monthNum}`;
    const name = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const shortName = d.toLocaleDateString('en-US', { month: 'short' });
    const monthName = d.toLocaleDateString('en-US', { month: 'long' });

    const prevDate = new Date(year, d.getMonth() - 1, 1);
    const prevMonthName = prevDate.toLocaleDateString('en-US', { month: 'long' });
    const prevShortName = prevDate.toLocaleDateString('en-US', { month: 'short' });
    const periodName = prevDate.getFullYear() === year
      ? `${prevShortName}–${shortName} ${year}`
      : `${prevShortName} ${prevDate.getFullYear()}–${shortName} ${year}`;

    months.push({
      key,
      name,
      periodName,
      shortName,
      monthName,
      prevMonthName,
      year,
      monthIndex: d.getMonth(),
    });
  }

  return months;
}

const MONTH_INDEX = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_PATTERN = /\b(january|february|march|april|may|june|july|august|september|sept|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\b/gi;

function findMonths(value) {
  return [...String(value || '').matchAll(MONTH_PATTERN)]
    .map((match) => MONTH_INDEX[match[0].slice(0, 3).toLowerCase()]);
}

/**
 * Displays billing cycles by their meter-reading months, e.g. "Aug–Sep 2026".
 * Legacy single-month labels are interpreted as the month ending the reading cycle.
 */
export function formatBillingPeriodLabel(period, billingMonth = '') {
  const rawPeriod = String(period || '').trim();
  const periodMonths = findMonths(rawPeriod);
  const billingMonths = findMonths(billingMonth);
  const distinctPeriodMonths = [...new Set(periodMonths)];
  const years = [...rawPeriod.matchAll(/\b(?:19|20)\d{2}\b/g)].map((match) => Number(match[0]));

  let startMonth;
  let endMonth;
  let startYear;
  let endYear;

  if (distinctPeriodMonths.length > 1) {
    startMonth = periodMonths[0];
    endMonth = periodMonths[periodMonths.length - 1];
    endYear = years[years.length - 1];
    startYear = years[0];

    if (years.length === 1 && startMonth > endMonth && endYear) {
      startYear = endYear - 1;
    } else if (years.length === 1) {
      startYear = endYear;
    }
  } else {
    const targetMonth = billingMonths.length
      ? billingMonths[billingMonths.length - 1]
      : periodMonths[periodMonths.length - 1];
    if (targetMonth === undefined) return rawPeriod;

    endMonth = targetMonth;
    startMonth = (endMonth + 11) % 12;
    endYear = years[years.length - 1];
    startYear = endYear !== undefined && endMonth === 0 ? endYear - 1 : endYear;
  }

  const startLabel = MONTH_SHORT_NAMES[startMonth];
  const endLabel = MONTH_SHORT_NAMES[endMonth];
  if (startYear !== undefined && endYear !== undefined && startYear !== endYear) {
    return `${startLabel} ${startYear}–${endLabel} ${endYear}`;
  }
  return `${startLabel}–${endLabel}${endYear !== undefined ? ` ${endYear}` : ''}`;
}

/**
 * Gets the full month name for the month immediately before the given year and monthIndex (0-11).
 */
export function getPreviousMonthName(year, monthIndex) {
  const d = new Date(year, monthIndex - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long' });
}

/**
 * Formats an ISO date string (e.g. "2026-07-15") into "15 July" without the year.
 */
export function formatPaymentDateWithoutYear(dateStr) {
  if (!dateStr) return '';
  try {
    const parts = String(dateStr).split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (!isNaN(d.getTime())) {
        const day = d.getDate();
        const month = d.toLocaleDateString('en-US', { month: 'long' });
        return `${day} ${month}`;
      }
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const day = d.getDate();
      const month = d.toLocaleDateString('en-US', { month: 'long' });
      return `${day} ${month}`;
    }
  } catch {
    return dateStr;
  }
  return dateStr;
}
