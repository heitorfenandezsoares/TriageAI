import { AuthService } from './auth.service.js';
import { PasswordResetService } from './password-reset.service.js';
export declare class AuthController {
    private authService;
    private passwordReset;
    constructor(authService: AuthService, passwordReset: PasswordResetService);
    signIn(signInDto: Record<string, any>): Promise<any>;
    register(registerDto: Record<string, any>): Promise<any>;
    forgotPassword(body: Record<string, any>): Promise<{
        message: string;
    }>;
    resetPassword(body: Record<string, any>): Promise<{
        message: string;
    }>;
}
