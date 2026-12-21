import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

// scrypt já vem no Node: não precisa de pacote nativo para gerar o hash.
const scryptAsync = promisify(scrypt);
const PARAMS = { N: 16384, r: 8, p: 1 };
const TAMANHO = 64;

export const gerarHash = async (senha) => {
  const sal = randomBytes(16);
  const hash = await scryptAsync(senha, sal, TAMANHO, PARAMS);
  return `scrypt$${sal.toString("base64")}$${hash.toString("base64")}`;
};

export const conferirSenha = async (senha, armazenado) => {
  const [tipo, salB64, hashB64] = String(armazenado).split("$");
  if (tipo !== "scrypt" || !salB64 || !hashB64) return false;
  const esperado = Buffer.from(hashB64, "base64");
  const hash = await scryptAsync(senha, Buffer.from(salB64, "base64"), esperado.length, PARAMS);
  return timingSafeEqual(hash, esperado);
};

// Senha inicial legível (sem 0/O, 1/l/I), ex.: "Kp7m-Qx4t-Wn9r".
export const gerarSenhaInicial = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bloco = () => Array.from({ length: 4 }, () => chars[randomInt(chars.length)]).join("");
  return `${bloco()}-${bloco()}-${bloco()}`;
};
