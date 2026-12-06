import { Body, Controller, Post, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Public } from './public.decorator.js';
import { PasswordResetService, senhaAceitavel } from './password-reset.service.js';

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private passwordReset: PasswordResetService,
  ) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  signIn(@Body() signInDto: Record<string, any>) {
    const email = texto(signInDto?.id) || texto(signInDto?.email);
    const senha = texto(signInDto?.senha);
    if (!email || !senha) throw new BadRequestException('Informe e-mail e senha.');
    return this.authService.signIn(email, senha);
  }

  @Post('register')
  register(@Body() registerDto: Record<string, any>) {
    const nome = texto(registerDto?.nome).trim();
    const id = texto(registerDto?.id).trim();
    const senha = texto(registerDto?.senha);
    if (!nome || nome.length > 120) throw new BadRequestException('Nome inválido.');
    if (!id || id.length > 254) throw new BadRequestException('E-mail/id inválido.');
    // Mesmas regras do frontend (auth/senha.ts): 8+ caracteres, ao menos uma letra e um número
    if (!senhaAceitavel(senha)) {
      throw new BadRequestException('A senha precisa ter 8+ caracteres, com letra e número.');
    }
    return this.authService.register({ nome, id, senha });
  }

  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  forgotPassword(@Body() body: Record<string, any>) {
    const id = texto(body?.id).trim();
    if (!id || id.length > 254) throw new BadRequestException('Informe o e-mail.');
    // Resposta idêntica para conta existente ou não, com limite atingido ou falha de envio.
    return this.passwordReset
      .solicitar(id)
      .catch(() => undefined)
      .then(() => ({ message: 'Se a conta existir, enviamos um link para o e-mail cadastrado.' }));
  }

  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  resetPassword(@Body() body: Record<string, any>) {
    const token = texto(body?.token);
    const senha = texto(body?.senha);
    if (!token || token.length > 200) throw new BadRequestException('Link inválido ou expirado.');
    return this.passwordReset.redefinir(token, senha).then(() => ({ message: 'Senha atualizada com sucesso.' }));
  }
}
