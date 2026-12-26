import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class GoogleLoginRequest {
  /** Mã đăng nhập (ID token) mà Google trả cho trình duyệt */
  @IsString({ message: 'Mã đăng nhập Google phải là chuỗi' })
  @IsNotEmpty({ message: 'Thiếu mã đăng nhập Google' })
  @MaxLength(5000)
  credential: string;
}
