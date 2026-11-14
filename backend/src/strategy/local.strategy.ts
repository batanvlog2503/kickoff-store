import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../modules/auth/auth.service.js';
import { UserResponseDto } from '../modules/users/dto/user.response.dto.js';
import { ApiResponse } from '../common/api-response.js';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'email', passwordField: 'password' });
  }

  async validate(email: string, password: string): Promise<UserResponseDto> {
    const user = await this.authService.validateLogin(email, password);
    if (!user) {
      const response = ApiResponse.error(
        'Email hoặc mật khẩu không chính xác !',
        'Failed',
        HttpStatus.UNAUTHORIZED,
      );

      throw new HttpException(response, HttpStatus.UNAUTHORIZED);
    }
    return user;
    // được passport gắn vào trong req.user đối tượng của Request
  }
}

//       {
//     "status": false,
//     "code": 401,
//     "errors": "Email hoặc mật khẩu không chính xác !",
//     "message": "Failed",
//     "timestamp": "2026-09-30T17:07:04.872Z"
// }
