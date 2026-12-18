import { describe, expect, it } from 'vitest';
import {
  formatCompactTHB,
  formatCompactUSD,
  formatHumidity,
  formatSignedPercent,
  formatTHB,
  formatTemperature,
  formatThaiDate,
  formatTimeICT,
  formatUSD,
  formatWind,
  getClockParts,
} from './format';

describe('clock and date formatting', () => {
  const sample = new Date('2026-12-17T07:32:18Z'); // 14:32:18 in Bangkok

  it('formats 24h Bangkok time', () => {
    expect(getClockParts(sample, '24h')).toEqual({
      hours: '14',
      minutes: '32',
      seconds: '18',
      period: '24H',
    });
  });

  it('formats 12h Bangkok time', () => {
    const parts = getClockParts(sample, '12h');
    expect(parts.hours).toBe('02');
    expect(parts.minutes).toBe('32');
    expect(parts.seconds).toBe('18');
    expect(parts.period).toBe('PM');
  });

  it('formats Thai full date with Buddhist year', () => {
    const date = formatThaiDate(sample);
    expect(date).toContain('พฤหัสบดี');
    expect(date).toContain('ธันวาคม');
    expect(date).toContain('2569');
  });

  it('formats ISO timestamps as ICT time', () => {
    expect(formatTimeICT('2026-12-17T07:32:18Z')).toBe('14:32:18 ICT');
    expect(formatTimeICT('')).toBe('--:--:-- ICT');
    expect(formatTimeICT('not-a-date')).toBe('--:--:-- ICT');
  });
});

describe('number and currency formatting', () => {
  it('formats THB with th-TH locale', () => {
    expect(formatTHB(1537755)).toContain('1,537,755');
    expect(formatTHB(1537755)).toContain('฿');
  });

  it('formats USD with en-US locale and two decimals', () => {
    expect(formatUSD(3704.219971)).toBe('$3,704.22');
    expect(formatUSD(119.0934, 2)).toBe('$119.09');
  });

  it('formats signed percentages', () => {
    expect(formatSignedPercent(2.481)).toBe('+2.48%');
    expect(formatSignedPercent(-1.2)).toBe('-1.20%');
    expect(formatSignedPercent(0)).toBe('0.00%');
  });

  it('formats compact chart range values', () => {
    expect(formatCompactTHB(1537755)).toContain('฿');
    expect(formatCompactTHB(1537755)).toContain('M');
    expect(formatCompactUSD(45217)).toContain('$');
    expect(formatCompactUSD(45217)).toContain('K');
  });

  it('formats weather values', () => {
    expect(formatTemperature(28.8)).toBe('28.8°C');
    expect(formatTemperature(32)).toBe('32°C');
    expect(formatWind(12)).toBe('12 KM/H');
    expect(formatHumidity(64.4)).toBe('64%');
  });
});
