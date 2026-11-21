import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { UserAddressesService } from './user-addresses.service.js';
import { ApiResponse, TApiResponse } from '../../common/api-response.js';
import { UserAddressResponseDto } from './dto/user-address.response.dto.js';
import { ValidationPipe } from '../../pipes/validation.pipe.js';
import { CreateUserAddressDto } from './dto/create-user-address.dto.js';

@Controller('v1/api/user-addresses')
export class UserAddressesController {
  constructor(private readonly userAddressesService: UserAddressesService) {}

  @Get('')
  @HttpCode(HttpStatus.OK)
  async findAll(): Promise<TApiResponse<UserAddressResponseDto[]>> {
    const result = await this.userAddressesService.findAll();

    return ApiResponse.ok(
      result,
      'Get All UserAddress Successfylly',
      HttpStatus.OK,
    );
  }

  @Post(':id')
  @HttpCode(HttpStatus.OK)
  async create(
    @Body(new ValidationPipe()) dto: CreateUserAddressDto,
    @Param('id') userId: string,
  ): Promise<TApiResponse<UserAddressResponseDto>> {
    const result = await this.userAddressesService.create(userId, dto);

    return ApiResponse.ok(result, 'create address Successfully', HttpStatus.OK);
  }
}
