export type TipoConta = 'paciente' | 'profissional';
export declare class PasswordReset {
    id: string;
    email: string;
    tipo: TipoConta;
    tokenHash: string;
    expiraEm: Date;
    usadoEm: Date | null;
    criadoEm: Date;
}
