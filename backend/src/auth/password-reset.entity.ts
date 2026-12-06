import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

export type TipoConta = 'paciente' | 'profissional';

@Entity('password_resets')
export class PasswordReset {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 20 })
  tipo: TipoConta;

  /** SHA-256 (hex) do token enviado por e-mail; o token em claro nunca é guardado. */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 64 })
  tokenHash: string;

  @Column({ type: 'datetime' })
  expiraEm: Date;

  @Column({ type: 'datetime', nullable: true })
  usadoEm: Date | null;

  @CreateDateColumn({ type: 'datetime', precision: 6 })
  criadoEm: Date;
}
