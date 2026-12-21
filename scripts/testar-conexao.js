// Testa a conexão do portal com o banco configurado no .env, do mesmo jeito que
// o servidor conecta (server/db.js). Uso: node scripts/testar-conexao.js
import { pool } from "../server/db.js";
import { config } from "../server/config.js";

try {
  const [[info]] = await pool.query(
    "SELECT VERSION() AS versao, DATABASE() AS banco, @@collation_connection AS collation",
  );
  const [[tls]] = await pool.query("SHOW STATUS LIKE 'Ssl_cipher'");
  const [[contagem]] = await pool.query(
    "SELECT (SELECT COUNT(*) FROM usuarios) AS usuarios, (SELECT COUNT(*) FROM unidades) AS unidades, (SELECT COUNT(*) FROM vagas) AS vagas",
  );
  console.log(`Host: ${config.db.host}:${config.db.port}`);
  console.log(`Servidor: ${info.versao} | banco: ${info.banco} | collation: ${info.collation}`);
  console.log(`TLS: ${tls.Value || "SEM TLS"}`);
  console.log(`Usuários: ${contagem.usuarios} | unidades: ${contagem.unidades} | vagas: ${contagem.vagas}`);
} catch (erro) {
  console.error(`FALHOU: ${erro.code || ""} ${erro.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
