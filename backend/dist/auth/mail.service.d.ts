import { ConfigService } from '@nestjs/config';
export declare class MailService {
    private config;
    private readonly logger;
    constructor(config: ConfigService);
    enviarRecuperacaoSenha(para: string, link: string): Promise<boolean>;
}
