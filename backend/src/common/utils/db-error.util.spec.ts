import {
  isDuplicateError,
  isInvalidValueError,
  isReferencedError,
} from './db-error.util.js';

describe('nhận diện lỗi PostgreSQL', () => {
  it('23505 là trùng dữ liệu', () => {
    expect(isDuplicateError({ code: '23505' })).toBe(true);
    expect(isDuplicateError({ code: '23503' })).toBe(false);
  });

  it('23503 là đang được bảng khác dùng', () => {
    expect(isReferencedError({ code: '23503' })).toBe(true);
  });

  it('22P02 và 22003 là client gửi sai định dạng', () => {
    expect(isInvalidValueError({ code: '22P02' })).toBe(true);
    expect(isInvalidValueError({ code: '22003' })).toBe(true);
  });

  it('lỗi không có mã thì không bị nhận nhầm', () => {
    expect(isDuplicateError(new Error('mất mạng'))).toBe(false);
    expect(isDuplicateError(null)).toBe(false);
  });
});
