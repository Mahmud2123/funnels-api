
"use strict";

const { validateNigerianPhone } = require('../../src/utils/phoneValidator');

describe('Phone Validator', () => {
  describe('validateNigerianPhone', () => {
    it('should validate 080 prefix', () => {
      const result = validateNigerianPhone('08012345678');
      expect(result.isValid).toBe(true);
      expect(result.normalized).toBe('08012345678');
    });

    it('should validate 081 prefix', () => {
      const result = validateNigerianPhone('08112345678');
      expect(result.isValid).toBe(true);
    });

    it('should validate 070 prefix', () => {
      const result = validateNigerianPhone('07012345678');
      expect(result.isValid).toBe(true);
    });

    it('should validate 090 prefix', () => {
      const result = validateNigerianPhone('09012345678');
      expect(result.isValid).toBe(true);
    });

    it('should validate 091 prefix', () => {
      const result = validateNigerianPhone('09112345678');
      expect(result.isValid).toBe(true);
    });

    it('should validate +234 format', () => {
      const result = validateNigerianPhone('+2348012345678');
      expect(result.isValid).toBe(true);
      expect(result.normalized).toBe('08012345678');
    });

    it('should validate 234 prefix', () => {
      const result = validateNigerianPhone('2348012345678');
      expect(result.isValid).toBe(true);
      expect(result.normalized).toBe('08012345678');
    });

    it('should reject invalid prefix', () => {
      const result = validateNigerianPhone('06012345678');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('prefix');
    });

    it('should reject wrong length', () => {
      const result = validateNigerianPhone('0801234567');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('11 digits');
    });

    it('should reject empty input', () => {
      const result = validateNigerianPhone('');
      expect(result.isValid).toBe(false);
    });

    it('should handle international format conversion', () => {
      const result = validateNigerianPhone('+2348012345678');
      expect(result.international).toBe('+2348012345678');
    });
  });
});