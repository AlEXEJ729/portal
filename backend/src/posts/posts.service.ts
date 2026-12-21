import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page: number, limit: number) {
    const [items, total] = await Promise.all([
      this.prisma.post.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, content: true, createdAt: true },
      }),
      this.prisma.post.count(),
    ]);

    return {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  create(title: string, content: string, authorId: number) {
    return this.prisma.post.create({
      data: { title, content, authorId },
      select: { id: true, title: true, content: true, createdAt: true },
    });
  }

  async update(id: number, title: string, content: string) {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    return this.prisma.post.update({
      where: { id },
      data: { title, content },
      select: { id: true, title: true, content: true, createdAt: true },
    });
  }

  async remove(id: number) {
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post) {
      throw new NotFoundException('Пост не найден');
    }
    await this.prisma.post.delete({ where: { id } });
    return { success: true };
  }
}
