import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthGuard } from './auth.guard.js';
import { UsersModule } from '../users/users.module.js';
import { PasswordReset } from './password-reset.entity.js';
import { PasswordResetService } from './password-reset.service.js';
import { MailService } from './mail.service.js';

@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([PasswordReset]),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        let secret = config.get<string>('JWT_SECRET');
        if (!secret || secret.length < 32) {
          if (config.get<string>('NODE_ENV') === 'production') {
            throw new Error('JWT_SECRET ausente ou curto demais (mínimo 32 caracteres).');
          }
          Logger.warn(
            'JWT_SECRET não definido (ou curto): usando segredo aleatório temporário. Os logins caem a cada reinício.',
            'AuthModule',
          );
          secret = randomBytes(48).toString('hex');
        }
        return { secret, signOptions: { expiresIn: '1h' } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PasswordResetService, MailService, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
