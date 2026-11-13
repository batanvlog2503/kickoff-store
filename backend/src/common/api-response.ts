import { HttpStatus } from '@nestjs/common';
import { ApiResponseKey } from '../enums/api-response-key.enum.js';
// ApiResponseData dùng để định nghĩa khuôn mẫu
interface ApiResponseData<T, E = unknown> {
  [ApiResponseKey.STATUS]: boolean;
  [ApiResponseKey.CODE]: HttpStatus;
  [ApiResponseKey.DATA]?: T;
  [ApiResponseKey.ERRORS]?: E;
  [ApiResponseKey.MESSAGE]: string;
  [ApiResponseKey.TIMESTAMP]: string;
}

export type TApiResponse<T, E = unknown> = ApiResponseData<T, E>;
// ì: Là một class chứa các phương thức tĩnh
// (static methods) giúp khởi tạo nhanh các đối tượng
// phản hồi theo đúng chuẩn đã định nghĩa ở trên,
// tránh việc phải lặp lại code khởi tạo object thủ công ở mọi Controller.

// bản chất trả về ApiResponseData
export class ApiResponse {
  private static getTimestamp(): string {
    return new Date().toISOString();
  }

  static ok<T>(
    data: T,
    message: string = '',
    httpStatus: HttpStatus = HttpStatus.OK,
  ): ApiResponseData<T> {
    return {
      [ApiResponseKey.STATUS]: true,
      [ApiResponseKey.CODE]: httpStatus,
      [ApiResponseKey.DATA]: data,
      [ApiResponseKey.MESSAGE]: message,
      [ApiResponseKey.TIMESTAMP]: this.getTimestamp(),
    };
  }

  static error<E>(
    errors: E,
    message: string,
    httpStatus: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
  ): ApiResponseData<never, E> {
    return {
      [ApiResponseKey.STATUS]: false,
      [ApiResponseKey.CODE]: httpStatus,
      [ApiResponseKey.ERRORS]: errors,
      [ApiResponseKey.MESSAGE]: message,
      [ApiResponseKey.TIMESTAMP]: this.getTimestamp(),
    };
  }

  static message(
    message: string,
    httpStatus: HttpStatus = HttpStatus.OK,
  ): ApiResponseData<string, unknown> {
    return {
      [ApiResponseKey.STATUS]:
        httpStatus === HttpStatus.OK || httpStatus === HttpStatus.CREATED,
      [ApiResponseKey.CODE]: httpStatus,
      [ApiResponseKey.MESSAGE]: message,
      [ApiResponseKey.TIMESTAMP]: this.getTimestamp(),
    };
  }
}
