  import { NestFactory } from '@nestjs/core';
  import { AppModule } from './app.module.js';
  import { ValidationPipe } from './pipes/validation.pipe.js';
  import { AllExceptionsFilter } from './exceptions/http-exception.filter.js';
  import cookieParser from 'cookie-parser';
  import { join } from 'node:path';
  import { NestExpressApplication } from '@nestjs/platform-express';
  async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    app.useGlobalPipes(new ValidationPipe());
    app.useGlobalFilters(new AllExceptionsFilter());
    app.enableCors({
      credentials: true,
      origin: process.env.FRONTEND_URL, // cho phép fe domain gọi api
    });

    app.use(cookieParser());

    app.useStaticAssets(join(process.cwd(), 'uploads'), {
      prefix: '/uploads/',
    });
    await app.listen(process.env.PORT ?? 3000);
  }
  await bootstrap();
