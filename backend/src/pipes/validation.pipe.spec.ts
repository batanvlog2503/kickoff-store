import { HttpException } from '@nestjs/common';
import { CreateUserDto } from '../modules/users/dto/create-user.dto.js';
import { ValidationPipe } from './validation.pipe.js';

describe('ValidationPipe', () => {
  const pipe = new ValidationPipe();
  const metadata = { type: 'body', metatype: CreateUserDto } as const;
  const validBody = {
    email: 'an@example.com',
    password: 'Abc12345@',
    fullName: 'An',
  };

  it('dữ liệu đúng thì cho qua', async () => {
    expect(await pipe.transform(validBody, metadata)).toEqual(validBody);
  });

  // Lỗ hổng từng có thật: gửi thêm role là thành admin
  it('bỏ field không có trong DTO', async () => {
    const result = await pipe.transform(
      { ...validBody, role: 'ADMIN' },
      metadata,
    );
    expect(result).not.toHaveProperty('role');
  });

  it('email sai thì báo lỗi 400 và chỉ ra đúng ô email', async () => {
    const error: HttpException = await pipe
      .transform({ ...validBody, email: 'khong-phai-email' }, metadata)
      .catch((e) => e);

    expect(error.getStatus()).toBe(400);
    expect(error.getResponse()).toHaveProperty('errors.email');
  });
});
