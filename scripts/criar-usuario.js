// Cria um usuário do portal ou redefine a senha de um existente.
// Uso:  node scripts/criar-usuario.js <login> "<Nome exibido>"
// Ex.:  node scripts/criar-usuario.js rh "RH"
// A senha é gerada e mostrada uma única vez na tela.
import { pool } from "../server/db.js";
import { gerarHash, gerarSenhaInicial } from "../server/senha.js";

const [login, nome] = process.argv.slice(2);

if (!login || !nome || !/^[a-z0-9._-]{2,40}$/.test(login)) {
  console.error('Uso: node scripts/criar-usuario.js <login> "<Nome>"   (login em minúsculas, sem espaços)');
  process.exit(1);
}

const senha = gerarSenhaInicial();
const hash = await gerarHash(senha);

const [r] = await pool.query(
  `INSERT INTO usuarios (login, nome, senha_hash) VALUES (?, ?, ?)
   ON DUPLICATE KEY UPDATE nome = VALUES(nome), senha_hash = VALUES(senha_hash), ativo = 1`,
  [login, nome, hash],
);

console.log(`${r.affectedRows === 1 ? "Usuário criado" : "Senha redefinida"}: ${login} (${nome})`);
console.log(`Senha: ${senha}`);
await pool.end();
