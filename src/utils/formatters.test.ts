import { describe, it, expect } from 'vitest';
import { formatMADParts } from './formatters';

describe('formatMADParts', () => {
  it('formats positive numbers correctly', () => {
    expect(formatMADParts(1250, 'fr').number).toBe('1 250,00');
  });

  it('formats negative numbers correctly', () => {
    expect(formatMADParts(-1250, 'fr').number).toBe('−1 250,00');
  });

  it('normalizes 0 to "0,00"', () => {
    expect(formatMADParts(0, 'fr').number).toBe('0,00');
  });

  it('normalizes -0 to "0,00"', () => {
    expect(formatMADParts(-0, 'fr').number).toBe('0,00');
  });
  
  it('normalizes tiny negative numbers that round to zero to "0,00"', () => {
    expect(formatMADParts(-0.001, 'fr').number).toBe('0,00');
  });
});
