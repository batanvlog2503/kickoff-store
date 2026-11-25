export function isDuplicateError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const err = error as { code?: string | number };

  return err.code === 'ER_DUP_ENTRY' || err.code === 1062;
}

// đều dùng để nhận diện lỗi MySQL và chuyển lỗi database thành exception phù hợp của NestJS.

export function isReferencedError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const err = error as {
    code?: string | number;
    errno?: number;
  };

  return (
    err.code === 'ER_ROW_IS_REFERENCED_2' ||
    err.code === 1451 ||
    err.errno === 1451
  );
}

// ví dụ review có FK từ product mà xóa pproduct đi trong khi review
// đã dùng thì lỗi
