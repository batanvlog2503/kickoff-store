import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './modules/users/users.module.js';
import { TestModule } from './modules/test/test.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { createKeyv } from '@keyv/redis';
import { QueueModule } from './modules/queue/queue.module.js';
import { BullModule } from '@nestjs/bull';
import { MailModule } from './modules/mail/mail.module.js';
import { UserAddressesModule } from './modules/user-addresses/user-addresses.module.js';
import { MediaAssetsModule } from './modules/media-assets/media-assets.module.js';
import { SeasonsModule } from './modules/seasons/seasons.module.js';
import { CompetitionsModule } from './modules/competitions/competitions.module.js';
import { TeamsModule } from './modules/teams/teams.module.js';
import { PlayersModule } from './modules/players/players.module.js';
import { PlayerImagesModule } from './modules/player-images/player-images.module.js';
import { KitDesignsModule } from './modules/kit-designs/kit-designs.module.js';
import { KitPlayersModule } from './modules/kit-players/kit-players.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { ProductVariantsModule } from './modules/product-variants/product-variants.module.js';
import { ProductImagesModule } from './modules/product-images/product-images.module.js';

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
        type: 'mysql',

        host: configService.get<string>('DATABASE_HOST'),

        port: Number(configService.get<string>('DATABASE_PORT')),

        username: configService.get<string>('DATABASE_USERNAME'),

        password: configService.get<string>('DATABASE_PASSWORD'),

        database: configService.get<string>('DATABASE_NAME'),

        entities: ['dist/entities/**/*.entity{.ts,.js}'],
        autoLoadEntities: true,
        synchronize: true,
        logging: true,
      }),
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: () => {
        const keyv = createKeyv('redis://localhost:6379', {
          namespace: 'kickoff',
        });
        keyv.on('error', (err) => console.error('REDIS ERROR:', err));
        return { stores: [keyv] };
      },
    }),
    QueueModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get<string>('REDIS_HOST', 'localhost'),
          port: Number(config.get('REDIS_PORT', 6379)),
          password: config.get<string>('REDIS_PASSWORD') || undefined,
        },
        defaultJobOptions: { attempts: 3, removeOnComplete: true },
      }),
    }),
    MailModule,
    UserAddressesModule,
    MediaAssetsModule,
    SeasonsModule,
    CompetitionsModule,
    TeamsModule,
    PlayersModule,
    PlayerImagesModule,
    KitDesignsModule,
    KitPlayersModule,
    ProductsModule,
    ProductVariantsModule,
    ProductImagesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

// luồng hoạt động
//src/entities/user.entity.ts   →  (nest build / tsc)  →  dist/entities/user.entity.js
