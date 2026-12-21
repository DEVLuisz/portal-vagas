import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config.js";
import { pool } from "./db.js";
import { ErroHttp } from "./erros.js";

// Login guardado num cookie assinado (HMAC). Nada fica em memória, então
// reiniciar o portal não desloga ninguém. Trocar a senha invalida as sessões
// antigas, porque a assinatura inclui um pedaço do hash da senha.
const COOKIE = "pv_sessao";
const DURACAO_MS = 10 * 60 * 60 * 1000; // 10 horas

const assinar = (texto) =>
  createHmac("sha256", config.segredoSessao).update(texto).digest("base64url");

const versaoSenha = (senhaHash) => senhaHash.slice(-16);

export const abrirSessao = (res, usuario) => {
  const dados = Buffer.from(
    JSON.stringify({ id: usuario.id, exp: Date.now() + DURACAO_MS, v: versaoSenha(usuario.senha_hash) }),
  ).toString("base64url");
  res.cookie(COOKIE, `${dados}.${assinar(dados)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: config.cookieSeguro,
    maxAge: DURACAO_MS,
    path: "/",
  });
};

export const fecharSessao = (res) => {
  res.clearCookie(COOKIE, { path: "/" });
};

const lerCookie = (req) => {
  const cabecalho = req.headers.cookie || "";
  for (const parte of cabecalho.split(";")) {
    const [nome, ...resto] = parte.trim().split("=");
    if (nome === COOKIE) return resto.join("=");
  }
  return null;
};

const lerSessao = (req) => {
  const valor = lerCookie(req);
  if (!valor) return null;
  const [dados, assinatura] = valor.split(".");
  if (!dados || !assinatura) return null;
  const esperada = Buffer.from(assinar(dados));
  const recebida = Buffer.from(assinatura);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const sessao = JSON.parse(Buffer.from(dados, "base64url").toString());
    return sessao.exp > Date.now() ? sessao : null;
  } catch {
    return null;
  }
};

export const exigirLogin = async (req, res, next) => {
  const sessao = lerSessao(req);
  if (!sessao) return next(new ErroHttp(401, "Faça login para continuar."));

  const [[usuario]] = await pool.query(
    "SELECT id, login, nome, senha_hash, ativo FROM usuarios WHERE id = ?",
    [sessao.id],
  );
  if (!usuario || !usuario.ativo || versaoSenha(usuario.senha_hash) !== sessao.v) {
    fecharSessao(res);
    return next(new ErroHttp(401, "Sessão expirada. Faça login novamente."));
  }

  req.usuario = { id: usuario.id, login: usuario.login, nome: usuario.nome, senha_hash: usuario.senha_hash };
  return next();
};

// Proteção contra CSRF: o navegador só deixa outro site mandar um cabeçalho
// próprio se o servidor liberar CORS, e o portal não libera.
export const exigirCabecalhoPortal = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.get("x-portal") !== "1") return next(new ErroHttp(403, "Requisição recusada."));
  return next();
};
