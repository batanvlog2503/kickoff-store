import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ForgotPasswordRequest {
  @IsEmail(
    {},
    {
      message: 'Email không đúng định dạng',
    },
  )
  @IsString({
    message: 'Email phải là chuỗi',
  })
  @IsNotEmpty({
    message: 'Email không được để trống',
  })
  email: string;
}
