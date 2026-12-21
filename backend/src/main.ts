import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loginRateLimit } from './auth/login-rate-limit.middleware';
import { getAllowedOrigins, getJwtSecret } from './config/security-config';

async function bootstrap() {
  getJwtSecret();
  const allowedOrigins = getAllowedOrigins();
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.use(loginRateLimit);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.listen(Number(process.env.PORT) || 3000);
}

void bootstrap().catch((error: unknown) => {
  console.error('Не удалось запустить School Portal:', error);
  process.exitCode = 1;
});
