import express from "express";
import rateLimit from "express-rate-limit";
import { pool } from "../db.js";
import { ErroHttp } from "../erros.js";
import { conferirSenha, gerarHash } from "../senha.js";
import { abrirSessao, exigirLogin, fecharSessao } from "../sessao.js";

const router = express.Router();

// 10 tentativas erradas a cada 15 min por endereço IP.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ mensagem: "Muitas tentativas. Aguarde 15 minutos e tente de novo." }),
});

router.post("/login", limiteLogin, async (req, res) => {
  const login = String(req.body?.login || "").trim().toLowerCase();
  const senha = String(req.body?.senha || "");
  if (!login || !senha) throw new ErroHttp(400, "Informe usuário e senha.");

  const [[usuario]] = await pool.query(
    "SELECT id, login, nome, senha_hash, ativo FROM usuarios WHERE login = ?",
    [login],
  );
  const ok = usuario && usuario.ativo && (await conferirSenha(senha, usuario.senha_hash));
  if (!ok) throw new ErroHttp(401, "Usuário ou senha incorretos.");

  await pool.query("UPDATE usuarios SET ultimo_acesso = UTC_TIMESTAMP() WHERE id = ?", [usuario.id]);
  abrirSessao(res, usuario);
  res.json({ id: usuario.id, login: usuario.login, nome: usuario.nome });
});

router.post("/logout", (req, res) => {
  fecharSessao(res);
  res.json({ ok: true });
});

router.get("/eu", exigirLogin, (req, res) => {
  const { id, login, nome } = req.usuario;
  res.json({ id, login, nome });
});

router.post("/senha", exigirLogin, async (req, res) => {
  const atual = String(req.body?.atual || "");
  const nova = String(req.body?.nova || "");
  if (!(await conferirSenha(atual, req.usuario.senha_hash))) {
    throw new ErroHttp(400, "A senha atual está incorreta.");
  }
  if (nova.length < 8) throw new ErroHttp(400, "A nova senha precisa ter pelo menos 8 caracteres.");
  if (nova === atual) throw new ErroHttp(400, "A nova senha precisa ser diferente da atual.");

  const hash = await gerarHash(nova);
  await pool.query("UPDATE usuarios SET senha_hash = ? WHERE id = ?", [hash, req.usuario.id]);
  abrirSessao(res, { id: req.usuario.id, senha_hash: hash });
  res.json({ ok: true });
});

export default router;
