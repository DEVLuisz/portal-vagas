// `npm run dev`: sobe o portal em modo de desenvolvimento.
//   - telas (Vite, recarrega sozinho ao salvar) em http://<servidor>:3100
//   - API (node --watch, reinicia ao salvar) em 127.0.0.1:3101, atrás do Vite
// Ctrl+C encerra os dois.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORTA_API = process.env.PORTAL_API_DEV_PORT || "3101";
const processos = [];
let encerrando = false;

const encerrar = (codigo = 0) => {
  if (encerrando) return;
  encerrando = true;
  for (const p of processos) if (p.exitCode === null) p.kill();
  setTimeout(() => process.exit(codigo), 500);
};

const iniciar = (nome, comando, args, opcoes) => {
  const p = spawn(comando, args, { stdio: ["ignore", "pipe", "pipe"], ...opcoes });
  const prefixo = `[${nome}] `;
  const repassar = (destino) => (dados) => {
    for (const linha of dados.toString().split(/\r?\n/)) if (linha) destino.write(prefixo + linha + "\n");
  };
  p.stdout.on("data", repassar(process.stdout));
  p.stderr.on("data", repassar(process.stderr));
  p.on("exit", (codigo) => {
    if (!encerrando) console.log(`${prefixo}parou (código ${codigo}). Encerrando o modo dev.`);
    encerrar(codigo ?? 0);
  });
  processos.push(p);
};

// dotenv não sobrescreve variáveis já definidas: PORTAL_PORT daqui vale mais que o .env.
iniciar("api", process.execPath, ["--watch", "server/app.js"], {
  cwd: raiz,
  env: { ...process.env, PORTAL_PORT: PORTA_API, PORTAL_DEV: "1" },
});

iniciar("web", process.execPath, [path.join("node_modules", "vite", "bin", "vite.js")], {
  cwd: path.join(raiz, "web"),
  env: { ...process.env, PORTAL_API_DEV_PORT: PORTA_API },
});

process.on("SIGINT", () => encerrar(0));
process.on("SIGTERM", () => encerrar(0));
