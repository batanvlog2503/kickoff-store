import { IsString, Length } from 'class-validator';

export class VerifyEmailDto {
  @IsString({ message: 'Mã xác nhận không hợp lệ' })
  @Length(64, 64, { message: 'Mã xác nhận không hợp lệ' })
  token: string;
}
