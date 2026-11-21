import { Module } from '@nestjs/common';
import { UserAddressesService } from './user-addresses.service.js';
import { UserAddressesController } from './user-addresses.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserAddress } from '../../entities/user-address.entity.js';
import { User } from '../../entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserAddress, User]), UsersModule],
  controllers: [UserAddressesController],
  providers: [UserAddressesService],
})
export class UserAddressesModule {}
