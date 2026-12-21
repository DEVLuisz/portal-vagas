// Log para o suporte: um e-mail curto de OK ou de ERRO (com o detalhe do erro)
// quando uma vaga é cadastrada. Usa as variáveis MAIL_* do .env.
//
// O nodemailer é carregado só na hora do envio: se ele não estiver instalado
// (falta rodar `npm install`), o portal funciona normalmente e só o log falha.

const SUPORTE_PADRAO = "suporte@gruporavanello.com.br";

let transporter;

const configurado = () =>
  Boolean(process.env.MAIL_HOST && process.env.MAIL_USER && process.env.MAIL_PASS);

const getTransporter = async () => {
  if (!transporter) {
    let nodemailer;
    try {
      ({ default: nodemailer } = await import("nodemailer"));
    } catch {
      throw new Error("Pacote nodemailer não instalado: rode `npm install` em C:\\portal-vagas.");
    }
    const port = Number(process.env.MAIL_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port,
      // 465 = TLS direto; 587 = STARTTLS (obrigatório: nada vai em texto puro).
      secure: port === 465,
      requireTLS: true,
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    });
  }
  return transporter;
};

const escapeHtml = (valor = "") =>
  String(valor)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

export const dataHoraBrasilia = (data = new Date()) =>
  data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

// Junta o que ajuda a diagnosticar: mensagem, códigos do MySQL/SMTP, pilha.
const descreverErro = (erro) => {
  if (!erro) return [];
  const campos = [
    ["Mensagem", erro.message || String(erro)],
    ["Código", erro.code],
    ["Status HTTP", erro.status],
    ["Erro do MySQL", erro.sqlMessage],
    ["SQLState", erro.sqlState],
    ["Resposta do servidor de e-mail", erro.response],
  ];
  return campos.filter(([, valor]) => valor !== undefined && valor !== null && valor !== "");
};

const enviar = async ({ sucesso, titulo, detalhes = [], erro }) => {
  const status = sucesso ? "OK" : "ERRO";
  const linhas = [["Data", dataHoraBrasilia()], ...detalhes, ...descreverErro(erro)];
  const pilha = erro?.stack ? `<pre style="white-space:pre-wrap">${escapeHtml(erro.stack)}</pre>` : "";

  const transporte = await getTransporter();
  await transporte.sendMail({
    from: `"Portal de Vagas - Log" <${process.env.MAIL_USER}>`,
    to: process.env.MAIL_TO_SUPORTE || SUPORTE_PADRAO,
    subject: `[Portal de Vagas] ${status} - ${titulo}`.replace(/[\r\n]+/g, " "),
    html: `
      <h2 style="color:${sucesso ? "#15803d" : "#C8102E"}">${status}: ${escapeHtml(titulo)}</h2>
      ${linhas.map(([rotulo, valor]) => `<p><b>${escapeHtml(rotulo)}:</b> ${escapeHtml(valor)}</p>`).join("")}
      ${pilha}
    `,
  });
};

/** Envia o log sem atrasar nem derrubar a resposta ao usuário do portal. */
export const notificarSuporte = (dados) => {
  if (!configurado()) {
    console.warn("Log para o suporte não enviado: faltam MAIL_HOST/MAIL_USER/MAIL_PASS no .env.");
    return;
  }
  enviar(dados).catch((erro) => {
    console.error("Falha ao enviar o log para o suporte:", erro.message);
  });
};
