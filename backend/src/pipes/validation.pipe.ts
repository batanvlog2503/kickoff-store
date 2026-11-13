import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { validate, ValidationError } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { error } from 'console';
import { ApiResponse } from '../common/api-response.js';

@Injectable()
export class ValidationPipe implements PipeTransform<any> {
  async transform(value: any, { metatype }: ArgumentMetadata) {
    if (!metatype || !this.toValidate(metatype)) {
      return value;
    }
    // console.log(metatype);
    const object = plainToInstance(metatype, value);

    const errors = await validate(object);

    const formatErrors = this.formatErrors(errors);

    // console.log(errors);
    if (errors.length > 0) {
      const response = ApiResponse.error(
        formatErrors,
        'Failed',
        HttpStatus.BAD_REQUEST,
      );

      throw new HttpException(response, HttpStatus.BAD_REQUEST);
    }
    // HttpStatus = con số trạng thái HTTP
    // HttpException = cách NestJS báo cho client rằng request bị lỗi

    return value;
  }

  private toValidate(metatype: Function): boolean {
    const types: Function[] = [String, Boolean, Number, Array, Object];
    return !types.includes(metatype);
  }
  private formatErrors(errors: ValidationError[]) {
    const result: Record<string, any> = {};

    errors.forEach((error) => {
      if (error.constraints) {
        result[error.property] = Object.values(error.constraints);
      }
    });

    return result;
  }
}
