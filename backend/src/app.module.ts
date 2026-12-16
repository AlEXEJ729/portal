import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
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
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'local-development-secret-change-me',
      signOptions: { expiresIn: '8h' },
    }),
  ],
  controllers: [AuthController, PostsController],
  providers: [PrismaService, UsersService, AuthService, PostsService, JwtAuthGuard, AdminGuard],
})
export class AppModule {}
