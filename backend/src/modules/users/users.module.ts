import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { EmailVerificationService } from './email-verification.service.js';
import { UsersController } from './users.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QueueModule } from '../queue/queue.module.js';
import { User } from '../../entities/user.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([User]), QueueModule],
  controllers: [UsersController],
  providers: [UsersService, EmailVerificationService],

  exports: [UsersService],
})
export class UsersModule {}
