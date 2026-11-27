import crypto from 'node:crypto';

/** Gera hash com scrypt e sal aleatório, no formato "sal:hash". */
export function gerarHashSenha(senha: string): string {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(senha, sal, 32).toString('hex');
  return `${sal}:${hash}`;
}

/** Compara a senha com o hash em tempo constante. */
export function conferirSenha(senha: string, armazenado: string): boolean {
  const [sal, hash] = String(armazenado || '').split(':');
  if (!sal || !hash) return false;
  const calculado = crypto.scryptSync(senha, sal, 32);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calculado.length && crypto.timingSafeEqual(calculado, esperado);
}
