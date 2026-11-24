export function isDuplicateError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const err = error as { code?: string | number };

  return err.code === 'ER_DUP_ENTRY' || err.code === 1062;
}
