import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { config } from "./config.js";

// TLS com a CA do MySQL: o certificado do servidor é validado contra ela.
// Com host em IP (127.0.0.1) o mysql2 não confere o nome, só a cadeia.
// Banco da Hostinger: DB_SSL=true usa TLS com as CAs públicas e confere o nome do host.
const ssl = config.dbSslCa
  ? { ca: readFileSync(config.dbSslCa, "utf8") }
  : config.dbSsl
    ? { rejectUnauthorized: true }
    : undefined;

// As colunas DATETIME guardam UTC. timezone "Z" faz o driver ler e gravar
// datas como UTC; a conversão para o horário de Brasília é feita na tela.
export const pool = mysql.createPool({
  ...config.db,
  ssl,
  timezone: "Z",
  // utf8mb4_unicode_ci existe no MySQL 8 e no MariaDB da Hostinger
  // (a utf8mb4_0900_ai_ci só existe no MySQL 8).
  charset: "utf8mb4_unicode_ci",
  connectionLimit: 5,
  waitForConnections: true,
  // Banco remoto (Hostinger): conexões paradas podem ser derrubadas pelo
  // servidor ou pela rede sem aviso. Conexões ociosas há mais de 20 s são
  // fechadas pelo pool (maxIdle < connectionLimit liga essa limpeza) e o
  // keep-alive do TCP ajuda a manter vivas as que estão em uso.
  maxIdle: 1,
  idleTimeout: 20_000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10_000,
  connectTimeout: 15_000,
});

export const comTransacao = async (fn) => {
  const conn = await pool.getConnection();
  let quebrada = false;
  try {
    await conn.beginTransaction();
    const resultado = await fn(conn);
    await conn.commit();
    return resultado;
  } catch (erro) {
    try {
      await conn.rollback();
    } catch {
      // Conexão caiu: o rollback também falha. Não devolver ao pool.
      quebrada = true;
    }
    throw erro;
  } finally {
    // Uma conexão quebrada devolvida ao pool seria reutilizada e daria
    // "Can't add new command when connection is in closed state" para sempre.
    if (quebrada) conn.destroy();
    else conn.release();
  }
};
