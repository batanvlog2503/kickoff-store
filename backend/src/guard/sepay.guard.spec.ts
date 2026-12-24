import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SepayGuard } from './sepay.guard.js';

// Dựng một request giả, chỉ có phần mà guard đọc tới
function createContext(authorization?: string) {
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }),
  } as unknown as ExecutionContext;
}

describe('SepayGuard', () => {
  const guard = new SepayGuard(new ConfigService({ SEPAY_API_KEY: 'bi-mat' }));

  it('đúng mã thì cho qua', () => {
    expect(guard.canActivate(createContext('Apikey bi-mat'))).toBe(true);
  });

  it('sai mã hoặc không gửi mã thì chặn', () => {
    expect(() => guard.canActivate(createContext('Apikey sai'))).toThrow(
      UnauthorizedException,
    );
    expect(() => guard.canActivate(createContext())).toThrow(
      UnauthorizedException,
    );
  });

  it('chủ shop quên cấu hình mã thì chặn hết', () => {
    const noKey = new SepayGuard(new ConfigService({ SEPAY_API_KEY: '' }));
    expect(() => noKey.canActivate(createContext('Apikey '))).toThrow(
      UnauthorizedException,
    );
  });
});
