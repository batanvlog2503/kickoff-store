import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserAddress } from '../../entities/user-address.entity.js';
import { Repository } from 'typeorm';
import { UserAddressResponseDto } from './dto/user-address.response.dto.js';
import { plainToInstance } from 'class-transformer';
import { CreateUserAddressDto } from './dto/create-user-address.dto.js';
import { UserResponseDto } from '../users/dto/user.response.dto.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class UserAddressesService {
  constructor(
    @InjectRepository(UserAddress)
    private readonly addressRepo: Repository<UserAddress>,
    private readonly userService: UsersService,
  ) {}

  async findAll(): Promise<UserAddressResponseDto[]> {
    const result = await this.addressRepo.find({});

    return plainToInstance(UserAddressResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  async create(
    userId: string,
    dto: CreateUserAddressDto,
  ): Promise<UserAddressResponseDto> {
    if (!userId) {
      throw new NotFoundException('Chưa nhận được thông tin người tạo');
    }

    const user = await this.userService.findById(userId);

    if (!user) {
      throw new NotFoundException('Không tìm thấy user');
    }

    const countAddress = await this.addressRepo.count({
      where: { userId: userId },
    });

    if (countAddress === 0) {
      dto.isDefault = true;
    } else {
      if (dto.isDefault === true) {
        await this.setClearDefault(userId);
      } else {
        dto.isDefault = false;
      }
    }

    const address = await this.addressRepo.create({ ...dto, user });

    const savedAddress = await this.addressRepo.save(address);

    return await plainToInstance(UserAddressResponseDto, savedAddress, {
      excludeExtraneousValues: true,
    });
  }

  async setClearDefault(userId: string): Promise<void> {
    if (!userId) {
      throw new NotFoundException('Không tìm thấy user');
    }

    await this.addressRepo.update({ userId: userId }, { isDefault: false });
  }

  async findAllAddressesByUserId(
    userId: string,
  ): Promise<UserAddressResponseDto[]> {
    if (!userId) {
      throw new NotFoundException('Chưa nhận được thông tin người tạo');
    }

    const user = await this.userService.findById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy user');
    }

    const addresses = await this.addressRepo.find({ where: { userId } });

    return await plainToInstance(UserAddressResponseDto, addresses, {
      excludeExtraneousValues: true,
    });
  }

  async findById(id: string): Promise<UserAddressResponseDto> {
    if (!id) {
      throw new NotFoundException('Không tìm thấy id của address');
    }

    const result = await this.addressRepo.findOne({ where: { id } });

    return await plainToInstance(UserAddressResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  // update(userId: string, id: string, dto: UpdateUserAddressDto) {
  //   return this.dataSource.transaction(async (manager) => {
  //     const repo = manager.getRepository(UserAddress);
  //     const address = await repo.findOne({ where: { id, userId } });
  //     if (!address) throw new NotFoundException('Address not found');

  //     if (dto.isDefault === false && address.isDefault) {
  //       throw new BadRequestException(
  //         'Hãy chọn địa chỉ khác làm mặc định thay vì bỏ mặc định của địa chỉ này',
  //       );
  //     }
  //     if (dto.isDefault === true) await repo.update({ userId }, { isDefault: false });

  //     Object.assign(address, dto);
  //     return repo.save(address);
  //   });
  // }
  //  remove(userId: string, id: string) {
  //   return this.dataSource.transaction(async (manager) => {
  //     const repo = manager.getRepository(UserAddress);
  //     const address = await repo.findOne({ where: { id, userId } });
  //     if (!address) throw new NotFoundException('Address not found');

  //     await repo.remove(address);

  //     // Nếu vừa xóa địa chỉ mặc định, chuyển mặc định sang địa chỉ mới nhất còn lại
  //     if (address.isDefault) {
  //       const next = await repo.findOne({ where: { userId }, order: { createdAt: 'DESC' } });
  //       if (next) await repo.update({ id: next.id }, { isDefault: true });
  //     }
  //     return { deleted: true };
  //   });
  // }
}
