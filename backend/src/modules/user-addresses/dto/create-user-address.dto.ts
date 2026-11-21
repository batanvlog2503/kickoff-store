import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateUserAddressDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recipientName: string;

  @Matches(/^[0-9+\s-]{8,30}$/, { message: 'phone is invalid' })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  province: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  district: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  ward: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  addressLine: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
