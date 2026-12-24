import { Expose, Type } from 'class-transformer';
export class UserSummaryDto {
  @Expose() id: string;
  @Expose() fullName: string;
  @Expose() email: string;
}
export class UserAddressResponseDto {
  @Expose()
  @Type(() => UserSummaryDto)
  user: UserSummaryDto;
  @Expose()
  id: string;
  @Expose()
  recipientName: string;
  @Expose()
  phone: string;
  @Expose()
  province: string;
  @Expose()
  district: string;
  @Expose()
  ward: string;
  @Expose()
  addressLine: string;
  @Expose()
  isDefault: boolean;
  @Expose()
  createdAt: Date;

  
}


