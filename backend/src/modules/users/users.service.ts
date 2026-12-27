import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserResponseDto } from './dto/user.response.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity.js';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { EmailVerificationService } from './email-verification.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly emailVerification: EmailVerificationService,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    // PostgreSQL phân biệt hoa thường, nên luôn lưu và tìm email bằng chữ thường
    const email = dto.email.toLowerCase();

    if (await this.userRepository.existsBy({ email })) {
      throw new ConflictException('Email đã tồn tại!!!');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = this.userRepository.create({
      ...dto,
      email,
      passwordHash: passwordHash,
    });

    const savedUser = await this.userRepository.save(user);
    await this.emailVerification.sendLink(savedUser.id, email);

    return plainToInstance(UserResponseDto, savedUser, {
      excludeExtraneousValues: true,
    });
  }

  async findAllUsers(): Promise<UserResponseDto[]> {
    const users = await this.userRepository.find({});

    return plainToInstance(UserResponseDto, users, {
      excludeExtraneousValues: true,
    });
  }

  async update(
    id: string,
    dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    Object.assign(user, dto); // chỉ ghi đè các field trong dto

    const savedUser = await this.userRepository.save(user);

    return plainToInstance(UserResponseDto, savedUser, {
      excludeExtraneousValues: true,
    });
  }

  async findById(id: string): Promise<UserResponseDto> {
    if (!id) {
      throw new NotFoundException('Id không tồn tại');
    }

    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  async findByEmail(email: string): Promise<User> {
    if (!email) {
      throw new NotFoundException('email không tồn tại');
    }

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email=:email', { email: email.toLowerCase() })
      .getOne();

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    return user;
  }

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    // Đổi được mật khẩu nghĩa là vừa bấm link trong email, nên email đúng là của họ
    const hashPassword = await bcrypt.hash(newPassword, 10);

    await this.userRepository.update(
      { id: userId },
      { passwordHash: hashPassword, emailVerified: true },
    );
  }

    // Admin: đổi trạng thái (khóa/mở). Sau đó nhớ revokeAllSessions ở AuthService
  // async updateStatus(id: string, status: UserStatus): Promise<UserResponseDto> {
  //   const user = await this.userRepository.findOneBy({ id });
  //   if (!user) throw new NotFoundException('Không tìm thấy người dùng');
  //   user.status = status;
  //   return toDt(await this.userRepository.save(user)) as UserResponseDto;
  // }

  // // Admin: đổi role
  // async updateRole(id: string, role: UserRole): Promise<UserResponseDto> {
  //   const user = await this.userRepository.findOneBy({ id });
  //   if (!user) throw new NotFoundException('Không tìm thấy người dùng');
  //   user.role = role;
  //   return toDto(await this.userRepository.save(user)) as UserResponseDto;
  // }

  // // ---------- DELETE (xóa mềm) ----------
  // // Không xóa cứng để giữ lịch sử đơn hàng
  // async remove(id: string): Promise<void> {
  //   const result = await this.userRepository.update(
  //     { id },
  //     { status: UserStatus.INACTIVE },
  //   );
  //   if (!result.affected) throw new NotFoundException('Không tìm thấy người dùng');
  // }
}
