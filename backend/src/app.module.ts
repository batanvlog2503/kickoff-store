import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { getRedisUrl } from './common/utils/redis.util.js';
import { CouponsModule } from './modules/coupons/coupons.module.js';
import { CustomDesignsModule } from './modules/custom-designs/custom-designs.module.js';
import { AppService } from './app.service.js';
import { UsersModule } from './modules/users/users.module.js';
import { TestModule } from './modules/test/test.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getDatabaseOptions } from './database/database-options.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv, type KeyvRedisConnect } from '@keyv/redis';
import { QueueModule } from './modules/queue/queue.module.js';
import { BullModule } from '@nestjs/bull';
import { MailModule } from './modules/mail/mail.module.js';
import { UserAddressesModule } from './modules/user-addresses/user-addresses.module.js';
import { MediaAssetsModule } from './modules/media-assets/media-assets.module.js';
import { SeasonsModule } from './modules/seasons/seasons.module.js';
import { CompetitionsModule } from './modules/competitions/competitions.module.js';
import { TeamsModule } from './modules/teams/teams.module.js';

import { KitDesignsModule } from './modules/kit-designs/kit-designs.module.js';

import { ProductsModule } from './modules/products/products.module.js';
import { ProductVariantsModule } from './modules/product-variants/product-variants.module.js';
import { ProductImagesModule } from './modules/product-images/product-images.module.js';
import { CartsModule } from './modules/carts/carts.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { WishlistsModule } from './modules/wishlists/wishlists.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { ReviewsModule } from './modules/reviews/reviews.module.js';

@Module({
  imports: [
    UsersModule,
    TestModule,
    AuthModule,
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        ...getDatabaseOptions((name) => configService.get<string>(name)),
        // Backend khởi động thì chạy các file migration chưa chạy, rồi mới nhận khách
        migrationsRun: true,
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        // RESP 2: Redis bản cũ (dưới 6) không hiểu lệnh HELLO của RESP 3
        // (kiểu của thư viện chỉ ghi RESP 3 nên phải ép kiểu)
        const redisOptions = {
          url: getRedisUrl(config),
          RESP: 2,
        } as unknown as KeyvRedisConnect;
        const keyv = createKeyv(redisOptions, { namespace: 'kickoff' });
        keyv.on('error', (err) => console.error('REDIS ERROR:', err));
        return { stores: [keyv] };
      },
    }),
    QueueModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        url: getRedisUrl(config),
        defaultJobOptions: { attempts: 3, removeOnComplete: true },
      }),
    }),
    MailModule,
    UserAddressesModule,
    MediaAssetsModule,
    SeasonsModule,
    CompetitionsModule,
    TeamsModule,
    KitDesignsModule,
    ProductsModule,
    ProductVariantsModule,
    ProductImagesModule,
    CartsModule,
    OrdersModule,
    WishlistsModule,
    PaymentsModule,
    ReviewsModule,
    DashboardModule,
    CouponsModule,
    CustomDesignsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

// luồng hoạt động
//src/entities/user.entity.ts   →  (nest build / tsc)  →  dist/entities/user.entity.js
