import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { getJwtSecret } from './config/security-config';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { AdminGuard } from './auth/guards/admin.guard';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PostsController } from './posts/posts.controller';
import { PostsService } from './posts/posts.service';
import { PrismaService } from './prisma/prisma.service';
import { UsersService } from './users/users.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: {
          expiresIn: '8h',
          algorithm: 'HS256',
          issuer: 'school-portal',
          audience: 'school-portal-api',
        },
      }),
    }),
  ],
  controllers: [AuthController, PostsController],
  providers: [PrismaService, UsersService, AuthService, PostsService, JwtAuthGuard, AdminGuard],
})
export class AppModule {}
