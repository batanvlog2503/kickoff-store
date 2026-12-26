import { getDeviceName } from './device.util.js';

describe('getDeviceName', () => {
  it.each([
    [
      'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36',
      'Chrome trên Windows',
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0',
      'Edge trên Windows',
    ],
    [
      'Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Safari/537.36',
      'Chrome trên Android',
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1',
      'Safari trên iPhone',
    ],
    [undefined, 'Trình duyệt khác trên thiết bị khác'],
  ])('%s', (userAgent, expected) => {
    expect(getDeviceName(userAgent)).toBe(expected);
  });
});
