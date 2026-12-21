const JWT_SECRET_PLACEHOLDERS = new Set([
  'local-development-secret-change-me',
  'replace-this-secret-before-deployment',
  'replace-with-at-least-32-random-characters',
]);

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32 || JWT_SECRET_PLACEHOLDERS.has(secret)) {
    throw new Error(
      'Ошибка конфигурации: задайте JWT_SECRET длиной не менее 32 символов случайного значения.',
    );
  }
  return secret;
}

export function getAllowedOrigins(): string[] {
  const configuredOrigins = process.env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if ((!configuredOrigins || configuredOrigins.length === 0) && process.env.NODE_ENV === 'production') {
    throw new Error('Ошибка конфигурации: в production необходимо задать CORS_ORIGINS.');
  }

  const origins = configuredOrigins?.length
    ? configuredOrigins
    : ['http://localhost:5173'];

  for (const origin of origins) {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error(`Ошибка конфигурации: некорректный origin в CORS_ORIGINS: ${origin}`);
    }

    if (
      parsedOrigin.origin !== origin ||
      !['http:', 'https:'].includes(parsedOrigin.protocol) ||
      origin === '*' ||
      (process.env.NODE_ENV === 'production' && parsedOrigin.protocol !== 'https:')
    ) {
      throw new Error(`Ошибка конфигурации: небезопасный origin в CORS_ORIGINS: ${origin}`);
    }
  }

  return origins;
}

export function isAllowedOrigin(origin: string): boolean {
  return getAllowedOrigins().includes(origin);
}
