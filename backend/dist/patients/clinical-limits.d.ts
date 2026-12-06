export declare const IDADE_MAX = 120;
export declare const PESO_MIN = 0.5;
export declare const PESO_MAX = 300;
export declare function idadeValida(v: unknown): boolean;
export declare function pesoValido(v: unknown): boolean;
export declare function validarIdadePeso(dados: {
    idade?: unknown;
    peso?: unknown;
}): void;
