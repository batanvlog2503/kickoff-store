import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ApiResponse } from '../common/api-response.js';


@Catch()
// Nó chạy khi trong quá trình xử lý request có exception được
// throw và exception đó đi lên mà không bị xử lý hết ở tầng bên dưới.
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    console.log('🔥 GLOBAL FILTER RUN');
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();

      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const data = exceptionResponse as any;

        message = data.message ?? message;
        errors = data.errors ?? null;
      }
    }

    const result = ApiResponse.error(errors, message, status);

    response.status(status).json(result);
  }
}
