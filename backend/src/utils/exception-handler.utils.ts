import {
  HttpStatus,
  InternalServerErrorException,
  Logger,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
// ghi log -> throw llaij error
export class ExceptionHandler {
  static error(error: unknown, logger: Logger): never {
    const err = error as Error;
    logger.error(`Lỗi: ${err.message}`, err.stack);
    throw error;
  }
}
// Đây là một hàm tiện ích để gom đoạn “ghi log rồi ném lại lỗi” vào một chỗ, thay vì lặp lại trong từng catch.