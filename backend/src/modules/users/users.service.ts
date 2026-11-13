import { ConflictException, Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserResponseDto } from './dto/user.response.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity.js';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const { email, password } = dto;

    if (await this.userRepository.existsBy({ email })) {
      throw new ConflictException('Email đã tồn tại!!!');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = this.userRepository.create({
      ...dto,
      passwordHash: passwordHash,
    });

    const savedUser = await this.userRepository.save(user);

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
}
