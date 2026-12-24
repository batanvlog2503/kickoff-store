import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiResponse } from '../common/api-response.js';
import { isInvalidValueError } from '../common/utils/db-error.util.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: unknown = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const data = exceptionResponse as Record<string, any>;
        message = data.message ?? message;
        errors = data.errors ?? null;
      }
    } else if (isInvalidValueError(exception)) {
      // MySQL bỏ qua id sai dạng, PostgreSQL thì báo lỗi. Đây là lỗi của client nên trả 400
      status = HttpStatus.BAD_REQUEST;
      message = 'Dữ liệu gửi lên không đúng định dạng';
    } else {
      // Lỗi runtime không lường trước: PHẢI log để biết nguyên nhân
      this.logger.error(
        exception instanceof Error ? exception.message : String(exception),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json(ApiResponse.error(errors, message, status));
  }
}
