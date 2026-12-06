var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity.js';
import { UserProfessional } from './user-professional.entity.js';
let UsersService = class UsersService {
    usersRepository;
    professionalsRepository;
    constructor(usersRepository, professionalsRepository) {
        this.usersRepository = usersRepository;
        this.professionalsRepository = professionalsRepository;
    }
    async findOne(email) {
        return this.usersRepository.findOne({ where: { email } });
    }
    async create(userDto) {
        const user = this.usersRepository.create(userDto);
        return this.usersRepository.save(user);
    }
    async findOneProfessional(email) {
        return this.professionalsRepository.findOne({ where: { email } });
    }
    async createProfessional(profDto) {
        const prof = this.professionalsRepository.create(profDto);
        return this.professionalsRepository.save(prof);
    }
    async findAccountByEmail(email) {
        const prof = await this.findOneProfessional(email);
        if (prof)
            return { tipo: 'profissional', email: prof.email };
        const user = await this.findOne(email);
        if (user)
            return { tipo: 'paciente', email: user.email };
        return null;
    }
    async updatePassword(tipo, email, senhaHash) {
        const repo = tipo === 'profissional' ? this.professionalsRepository : this.usersRepository;
        const res = await repo.update({ email }, { senhaHash });
        return (res.affected ?? 0) > 0;
    }
};
UsersService = __decorate([
    Injectable(),
    __param(0, InjectRepository(User)),
    __param(1, InjectRepository(UserProfessional)),
    __metadata("design:paramtypes", [Repository,
        Repository])
], UsersService);
export { UsersService };
//# sourceMappingURL=users.service.js.map