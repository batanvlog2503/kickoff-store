// Nhận diện lỗi của PostgreSQL để đổi thành exception phù hợp của NestJS.
// Danh sách mã lỗi: https://www.postgresql.org/docs/current/errcodes-appendix.html

const UNIQUE_VIOLATION = '23505'; // trùng giá trị ở cột UNIQUE
const FOREIGN_KEY_VIOLATION = '23503'; // vi phạm khóa ngoại
const INVALID_TEXT = '22P02'; // sai định dạng, ví dụ id = 'abc'
const OUT_OF_RANGE = '22003'; // số vượt quá giới hạn của cột

// TypeORM chép mã lỗi của database vào error.code
function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }
  return (error as { code?: string }).code;
}

export function isDuplicateError(error: unknown): boolean {
  return getErrorCode(error) === UNIQUE_VIOLATION;
}

// Chỉ dùng khi XÓA: có dòng ở bảng khác đang trỏ tới dòng này.
// Ví dụ xóa product trong khi review vẫn còn khóa ngoại tới product đó.
// Lưu ý: PostgreSQL dùng chung mã này cả khi THÊM dòng có khóa ngoại không tồn tại.
export function isReferencedError(error: unknown): boolean {
  return getErrorCode(error) === FOREIGN_KEY_VIOLATION;
}

// Client gửi giá trị sai kiểu, ví dụ GET /teams/abc
export function isInvalidValueError(error: unknown): boolean {
  const code = getErrorCode(error);
  return code === INVALID_TEXT || code === OUT_OF_RANGE;
}
