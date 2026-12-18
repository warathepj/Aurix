import type { ClockFormat } from '../types';

export const BANGKOK_TIME_ZONE = 'Asia/Bangkok';

export type ClockParts = {
  hours: string;
  minutes: string;
  seconds: string;
  period: string;
};

export function getClockParts(date: Date, format: ClockFormat = '24h'): ClockParts {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: BANGKOK_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: format === '12h' ? 'h12' : 'h23',
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  const dayPeriod = pick('dayPeriod').toUpperCase();
  return {
    hours: pick('hour').padStart(2, '0'),
    minutes: pick('minute').padStart(2, '0'),
    seconds: pick('second').padStart(2, '0'),
    period: format === '12h' ? dayPeriod || 'AM' : '24H',
  };
}

export function formatThaiDate(date: Date): string {
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: BANGKOK_TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTimeICT(iso: string): string {
  if (!iso) {
    return '--:--:-- ICT';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '--:--:-- ICT';
  }
  const parts = getClockParts(date, '24h');
  return `${parts.hours}:${parts.minutes}:${parts.seconds} ICT`;
}

export function formatTHB(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatUSD(value: number, fractionDigits = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatCompactTHB(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCompactUSD(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatSignedUSD(value: number, fractionDigits = 0): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${formatUSD(Math.abs(value), fractionDigits)}`;
}

function trimDecimal(value: number, digits = 1): string {
  const fixed = value.toFixed(digits);
  return fixed.replace(/\.0+$/, '');
}

export function formatTemperature(value: number): string {
  return `${trimDecimal(value, 1)}°C`;
}

export function formatWind(value: number): string {
  return `${trimDecimal(value, 1)} KM/H`;
}

export function formatHumidity(value: number): string {
  return `${Math.round(value)}%`;
}
