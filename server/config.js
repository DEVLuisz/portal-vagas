import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Sempre lê C:\portal-vagas\.env, de onde quer que o servidor seja iniciado.
export const RAIZ = path.resolve(__dirname, "..");
const lido = dotenv.config({ path: path.join(RAIZ, ".env"), quiet: true });

const obrigatoria = (nome) => {
  const valor = process.env[nome];
  if (!valor && lido.error) {
    throw new Error(
      `Não foi possível ler ${path.join(RAIZ, ".env")} (${lido.error.code || lido.error.message}). ` +
        "Confira se o arquivo existe e se o usuário do Windows tem permissão de leitura.",
    );
  }
  if (!valor) throw new Error(`Variável ${nome} não definida no .env`);
  return valor;
};

export const config = {
  porta: Number(process.env.PORTAL_PORT || 3100),
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    database: obrigatoria("DB_NAME"),
    user: obrigatoria("DB_USER"),
    password: obrigatoria("DB_PASS"),
  },
  // Certificado da CA do MySQL (ex.: C:\mysql\data\ca.pem). Com ele a conexão
  // usa TLS e confere o certificado do servidor. O mysql2 3.26+ exige isso para
  // o login caching_sha2_password do MySQL 8.4 quando a senha não está em cache.
  dbSslCa: process.env.DB_SSL_CA || "",
  // "true" para usar TLS validando o certificado pelas CAs públicas do Node
  // (ex.: banco MySQL hospedado). Ignorado quando DB_SSL_CA existe.
  dbSsl: process.env.DB_SSL === "true",
  // Chave que assina o cookie de login. Trocar a chave desloga todo mundo.
  segredoSessao: obrigatoria("SESSION_SECRET"),
  // Só "true" se o portal for acessado por https (aí o cookie só trafega cifrado).
  cookieSeguro: process.env.COOKIE_SECURE === "true",
  webDist: path.join(RAIZ, "web", "dist"),
};
