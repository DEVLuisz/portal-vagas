import fs from "node:fs";
import path from "node:path";
import express from "express";
import compression from "compression";
import helmet from "helmet";
import multer from "multer";

import { config } from "./config.js";
import { ErroHttp } from "./erros.js";
import { LIMITE_MB } from "./imagem.js";
import { iniciarExpiracaoAutomatica } from "./expiracao.js";
import { exigirCabecalhoPortal, exigirLogin } from "./sessao.js";
import rotasAuth from "./rotas/auth.js";
import rotasVagas from "./rotas/vagas.js";

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "blob:"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        // O portal roda por http na rede interna.
        upgradeInsecureRequests: null,
      },
    },
    // Sem https, estes cabeçalhos só geram avisos no navegador.
    strictTransportSecurity: false,
    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
  }),
);
app.use(compression());
app.use(express.json({ limit: "50kb" }));

app.use("/api", exigirCabecalhoPortal);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api", rotasAuth);
app.use("/api", exigirLogin, rotasVagas);
app.use("/api", (req, res) => res.status(404).json({ mensagem: "Rota não encontrada." }));

// Telas do portal (React, gerado em web/dist por `npm run build`).
if (fs.existsSync(path.join(config.webDist, "index.html"))) {
  app.use(
    express.static(config.webDist, {
      index: false,
      setHeaders: (res, arquivo) => {
        if (arquivo.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    }),
  );
  app.get(/^(?!\/(api|assets)(\/|$)).*/, (req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(config.webDist, "index.html"));
  });
} else {
  console.warn("web/dist não encontrado: rode `npm run build` para gerar as telas do portal.");
}

// eslint-disable-next-line no-unused-vars
app.use((erro, req, res, next) => {
  if (erro instanceof multer.MulterError) {
    const mensagem =
      erro.code === "LIMIT_FILE_SIZE"
        ? `A imagem passa de ${LIMITE_MB} MB. Escolha um arquivo menor.`
        : "Erro no envio da imagem.";
    return res.status(400).json({ mensagem });
  }
  if (erro instanceof ErroHttp) return res.status(erro.status).json({ mensagem: erro.message });
  if (erro?.type === "entity.parse.failed") return res.status(400).json({ mensagem: "Requisição inválida." });

  console.error(new Date().toISOString(), "ERRO NÃO TRATADO:", erro);
  return res.status(500).json({ mensagem: "Erro interno. Tente novamente." });
});

// No modo dev a API fica só local: quem atende a rede é o Vite (scripts/dev.js).
const host = process.env.PORTAL_DEV ? "127.0.0.1" : "0.0.0.0";

app.listen(config.porta, host, () => {
  console.log(`${new Date().toISOString()} Portal de vagas rodando na porta ${config.porta}`);
  iniciarExpiracaoAutomatica();
});
