  import { NestFactory } from '@nestjs/core';
  import { AppModule } from './app.module.js';
  import { ValidationPipe } from './pipes/validation.pipe.js';
  import { AllExceptionsFilter } from './exceptions/http-exception.filter.js';
  import cookieParser from 'cookie-parser';
  import { join } from 'node:path';
  import { NestExpressApplication } from '@nestjs/platform-express';
  import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
  async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    app.useGlobalPipes(new ValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    app.enableCors({
      credentials: true,
      origin: process.env.FRONTEND_URL, // cho phép fe domain gọi api
    });

    // Khi deploy, request đi qua Caddy rồi mới tới đây. Không có dòng này thì
    // request.ip luôn là IP của Caddy, một người bị khóa là cả shop bị khóa
    if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

    app.use(cookieParser());

    app.useStaticAssets(join(process.cwd(), 'uploads'), {
      prefix: '/uploads/',
    });

    // Swagger: tài liệu API tại /docs (bản JSON tại /docs-json). Không bật ở production.
    if (process.env.NODE_ENV !== 'production') {
      const config = new DocumentBuilder()
        .setTitle('KickOff Store API')
        .setVersion('1.0')
        .addBearerAuth() // hiện nút Authorize để dán access token
        .addSecurityRequirements('bearer') // gửi token kèm mọi request
        .build();

      SwaggerModule.setup('docs', app, () =>
        SwaggerModule.createDocument(app, config),
      );
    }

    await app.listen(process.env.PORT ?? 3000);
  }
  await bootstrap();
