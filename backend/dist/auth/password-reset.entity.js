var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';
let PasswordReset = class PasswordReset {
    id;
    email;
    tipo;
    tokenHash;
    expiraEm;
    usadoEm;
    criadoEm;
};
__decorate([
    PrimaryGeneratedColumn('uuid'),
    __metadata("design:type", String)
], PasswordReset.prototype, "id", void 0);
__decorate([
    Index(),
    Column({ type: 'varchar', length: 254 }),
    __metadata("design:type", String)
], PasswordReset.prototype, "email", void 0);
__decorate([
    Column({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], PasswordReset.prototype, "tipo", void 0);
__decorate([
    Index({ unique: true }),
    Column({ type: 'varchar', length: 64 }),
    __metadata("design:type", String)
], PasswordReset.prototype, "tokenHash", void 0);
__decorate([
    Column({ type: 'datetime' }),
    __metadata("design:type", Date)
], PasswordReset.prototype, "expiraEm", void 0);
__decorate([
    Column({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PasswordReset.prototype, "usadoEm", void 0);
__decorate([
    CreateDateColumn({ type: 'datetime', precision: 6 }),
    __metadata("design:type", Date)
], PasswordReset.prototype, "criadoEm", void 0);
PasswordReset = __decorate([
    Entity('password_resets')
], PasswordReset);
export { PasswordReset };
//# sourceMappingURL=password-reset.entity.js.map