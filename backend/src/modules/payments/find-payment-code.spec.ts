import { findPaymentCode } from './find-payment-code.js';

describe('findPaymentCode', () => {
  it.each([
    ['KO261226A1B2C3', 'KO261226A1B2C3'],
    ['MBVCB.123.KO261226A1B2C3.CT tu 0123 NGUYEN VAN A', 'KO261226A1B2C3'],
    ['ko261226a1b2c3 chuyen tien', 'KO261226A1B2C3'],
    ['KO261226 A1B2C3', 'KO261226A1B2C3'],
    ['TS261226ABCDE', null], // đơn của web khác dùng chung tài khoản
    ['an trua', null],
    ['', null],
  ])('%s', (content, code) => {
    expect(findPaymentCode(content)).toBe(code);
  });
});
