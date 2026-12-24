import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { UserAddress } from '../../entities/user-address.entity.js';
import { UserAddressResponseDto } from './dto/user-address.response.dto.js';
import { CreateUserAddressDto } from './dto/create-user-address.dto.js';
import { UpdateUserAddressDto } from './dto/update-user-address.dto.js';

@Injectable()
export class UserAddressesService {
  constructor(
    @InjectRepository(UserAddress)
    private readonly addressRepo: Repository<UserAddress>,
    private readonly dataSource: DataSource,
  ) {}

  private toDto(address: UserAddress): UserAddressResponseDto {
    return plainToInstance(UserAddressResponseDto, address, {
      excludeExtraneousValues: true,
    });
  }

  // Địa chỉ mặc định lên đầu
  async findMine(userId: string): Promise<UserAddressResponseDto[]> {
    const addresses = await this.addressRepo.find({
      where: { userId },
      order: { isDefault: 'DESC', id: 'DESC' },
    });
    return addresses.map((address) => this.toDto(address));
  }

  // Dùng transaction vì phải sửa nhiều dòng: bỏ mặc định cũ rồi mới thêm địa chỉ mới
  create(
    userId: string,
    dto: CreateUserAddressDto,
  ): Promise<UserAddressResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const count = await manager.count(UserAddress, { where: { userId } });

      // Địa chỉ đầu tiên luôn là mặc định
      const isDefault = count === 0 || dto.isDefault === true;
      if (isDefault) await this.clearDefault(manager, userId);

      const address = manager.create(UserAddress, {
        ...dto,
        userId,
        isDefault,
      });
      return this.toDto(await manager.save(address));
    });
  }

  update(
    userId: string,
    id: string,
    dto: UpdateUserAddressDto,
  ): Promise<UserAddressResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const address = await this.getMine(manager, userId, id);

      if (dto.isDefault === false && address.isDefault) {
        throw new BadRequestException(
          'Hãy chọn địa chỉ khác làm mặc định thay vì bỏ mặc định của địa chỉ này',
        );
      }
      if (dto.isDefault === true) await this.clearDefault(manager, userId);

      Object.assign(address, dto);
      return this.toDto(await manager.save(address));
    });
  }

  remove(userId: string, id: string): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const address = await this.getMine(manager, userId, id);
      const wasDefault = address.isDefault;
      await manager.remove(address);

      // Vừa xóa địa chỉ mặc định thì chuyển mặc định sang địa chỉ mới nhất còn lại
      if (wasDefault) {
        const next = await manager.findOne(UserAddress, {
          where: { userId },
          order: { id: 'DESC' },
        });
        if (next) {
          await manager.update(
            UserAddress,
            { id: next.id },
            { isDefault: true },
          );
        }
      }
    });
  }

  // Tìm theo cả id và userId, nên đổi id trên URL cũng không lấy được địa chỉ của người khác
  private async getMine(manager: EntityManager, userId: string, id: string) {
    const address = await manager.findOne(UserAddress, {
      where: { id, userId },
    });
    if (!address) throw new NotFoundException('Không tìm thấy địa chỉ');
    return address;
  }

  private async clearDefault(manager: EntityManager, userId: string) {
    await manager.update(UserAddress, { userId }, { isDefault: false });
  }
}
