import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { GoogleAuthService } from './google-auth.service.js';

const profile = {
  googleId: 'google-1',
  email: 'lan@gmail.com',
  fullName: 'Lan',
};

describe('GoogleAuthService', () => {
  // Bảng users giả: chỉ là một mảng, nên test không cần database
  let users: any[];
  let service: GoogleAuthService;

  beforeEach(() => {
    users = [];
    const repository: any = {
      findOneBy: async (where: any) => {
        const [key, value] = Object.entries(where)[0];
        return users.find((user) => user[key] === value) ?? null;
      },
      create: (user: any) => ({ id: '9', role: 'CUSTOMER', ...user }),
      save: async (user: any) => {
        if (!users.includes(user)) users.push(user);
        return user;
      },
    };
    const config: any = { get: () => 'client-id' };
    service = new GoogleAuthService(config, repository);
  });

  // Giả câu trả lời của thư viện Google
  function fakeGoogle(payload: any) {
    (service as any).googleClient = {
      verifyIdToken: vi.fn(async () => ({ getPayload: () => payload })),
    };
  }

  it('chưa có tài khoản thì tạo khách mới, không có mật khẩu', async () => {
    const { user, justLinked } = await service.findOrCreateUser(profile);
    expect(user.email).toBe('lan@gmail.com');
    expect(user.role).toBe('CUSTOMER');
    expect(user.passwordHash).toBeNull();
    expect(justLinked).toBe(false);
  });

  it('đăng nhập lần hai vào đúng tài khoản cũ, kể cả khi đã đổi email Google', async () => {
    await service.findOrCreateUser(profile);
    const again = await service.findOrCreateUser({
      ...profile,
      email: 'moi@gmail.com',
    });
    expect(again.user.email).toBe('lan@gmail.com');
    expect(users).toHaveLength(1);
  });

  it('trùng email với tài khoản mật khẩu: giữ quyền, bỏ mật khẩu cũ', async () => {
    users.push({
      id: '1',
      email: 'lan@gmail.com',
      role: 'ADMIN',
      googleId: null,
      passwordHash: 'cu',
    });
    const { user, justLinked } = await service.findOrCreateUser(profile);
    expect(user).toMatchObject({
      id: '1',
      role: 'ADMIN',
      googleId: 'google-1',
      passwordHash: null,
    });
    expect(justLinked).toBe(true);
  });

  it('email đã nối với tài khoản Google khác thì từ chối', async () => {
    users.push({ id: '1', email: 'lan@gmail.com', googleId: 'google-khac' });
    await expect(service.findOrCreateUser(profile)).rejects.toThrow(
      ConflictException,
    );
  });

  it('email chưa được Google xác minh thì từ chối', async () => {
    fakeGoogle({ sub: '1', email: 'lan@gmail.com', email_verified: false });
    await expect(service.getProfile('ma')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('chỉ nhận mã cấp cho đúng web này', async () => {
    fakeGoogle({ sub: '1', email: 'LAN@gmail.com', email_verified: true });
    const result = await service.getProfile('ma');
    expect(result).toEqual({
      googleId: '1',
      email: 'lan@gmail.com',
      fullName: 'lan',
    });
    expect((service as any).googleClient.verifyIdToken).toHaveBeenCalledWith({
      idToken: 'ma',
      audience: 'client-id',
    });
  });
});
