import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service.js';
import { MailService } from './mail.service.js';
import { PasswordReset } from './password-reset.entity.js';
export declare function senhaAceitavel(senha: string): boolean;
export declare const hashToken: (token: string) => string;
export declare class PasswordResetService {
    private repo;
    private users;
    private mail;
    private config;
    constructor(repo: Repository<PasswordReset>, users: UsersService, mail: MailService, config: ConfigService);
    solicitar(id: string): Promise<void>;
    redefinir(token: string, senha: string): Promise<void>;
}
