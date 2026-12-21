import express from "express";
import { comTransacao, pool } from "../db.js";
import { ErroHttp } from "../erros.js";
import { dataHoraBrasilia, notificarSuporte } from "../email.js";
import { processarImagem, uploadImagem } from "../imagem.js";

const router = express.Router();

const SELECT_VAGA = `
  SELECT v.id, v.titulo, v.unidade_id, u.nome AS unidade, u.endereco, u.cidade, v.descricao,
         v.imagem IS NOT NULL AS tem_imagem, v.expira_em, v.status,
         v.criado_em, uc.nome AS criado_por,
         v.atualizado_em, ua.nome AS atualizado_por,
         v.encerrado_em, ue.nome AS encerrado_por
    FROM vagas v
    JOIN unidades u  ON u.id = v.unidade_id
    JOIN usuarios uc ON uc.id = v.criado_por
    LEFT JOIN usuarios ua ON ua.id = v.atualizado_por
    LEFT JOIN usuarios ue ON ue.id = v.encerrado_por`;

const formatar = (v) => {
  const versao = (v.atualizado_em || v.criado_em).getTime();
  return {
    id: v.id,
    titulo: v.titulo,
    unidadeId: v.unidade_id,
    unidade: v.unidade,
    endereco: v.endereco,
    cidade: v.cidade,
    descricao: v.descricao,
    imagemUrl: v.tem_imagem ? `/api/vagas/${v.id}/imagem?v=${versao}` : null,
    expiraEm: v.expira_em,
    status: v.status,
    criadoEm: v.criado_em,
    criadoPor: v.criado_por,
    atualizadoEm: v.atualizado_em,
    atualizadoPor: v.atualizado_por,
    encerradoEm: v.encerrado_em,
    encerradoPor: v.encerrado_por,
  };
};

const idValido = (valor) => {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new ErroHttp(404, "Vaga não encontrada.");
  return id;
};

const buscarVaga = async (id) => {
  const [[vaga]] = await pool.query(`${SELECT_VAGA} WHERE v.id = ?`, [id]);
  if (!vaga) throw new ErroHttp(404, "Vaga não encontrada.");
  return vaga;
};

// Confere e normaliza os campos enviados pelo formulário.
const lerCampos = async (body) => {
  const titulo = String(body.titulo || "").trim().replace(/\s+/g, " ");
  const descricao = String(body.descricao || "").replace(/\r\n?/g, "\n").trim();
  const unidadeId = Number(body.unidadeId);
  const prazo = String(body.expiraEm || "").trim();

  if (titulo.length < 3 || titulo.length > 120) {
    throw new ErroHttp(400, "O nome da vaga precisa ter entre 3 e 120 caracteres.");
  }
  if (descricao.length < 10 || descricao.length > 4000) {
    throw new ErroHttp(400, "A descrição precisa ter entre 10 e 4.000 caracteres.");
  }

  const [[unidade]] = await pool.query("SELECT id FROM unidades WHERE id = ? AND ativo = 1", [unidadeId]);
  if (!unidade) throw new ErroHttp(400, "Escolha uma unidade da lista.");

  let expiraEm = null;
  if (prazo) {
    expiraEm = new Date(prazo);
    const agora = Date.now();
    if (Number.isNaN(expiraEm.getTime())) throw new ErroHttp(400, "Data de encerramento inválida.");
    if (expiraEm.getTime() < agora + 60_000) {
      throw new ErroHttp(400, "A data de encerramento precisa estar no futuro.");
    }
    if (expiraEm.getTime() > agora + 730 * 86_400_000) {
      throw new ErroHttp(400, "O prazo máximo é de 2 anos. Para mais tempo, use “sem prazo”.");
    }
    expiraEm.setSeconds(0, 0);
  }

  return { titulo, descricao, unidadeId, expiraEm };
};

const registrarEvento = (conn, vagaId, acao, usuarioId, detalhes = null) =>
  conn.query(
    "INSERT INTO vagas_eventos (vaga_id, acao, usuario_id, detalhes) VALUES (?, ?, ?, ?)",
    [vagaId, acao, usuarioId, detalhes],
  );

router.get("/unidades", async (req, res) => {
  const [unidades] = await pool.query(
    "SELECT id, nome, endereco, cidade FROM unidades WHERE ativo = 1 ORDER BY ordem, nome",
  );
  res.json(unidades);
});

// ?situacao=abertas (padrão) ou ?situacao=todas (tela de histórico)
router.get("/vagas", async (req, res) => {
  const todas = req.query.situacao === "todas";
  const filtro = todas
    ? "ORDER BY v.criado_em DESC LIMIT 1000"
    : `WHERE v.status = 'aberta' AND (v.expira_em IS NULL OR v.expira_em > UTC_TIMESTAMP())
       ORDER BY v.criado_em DESC`;
  const [vagas] = await pool.query(`${SELECT_VAGA} ${filtro}`);
  res.json(vagas.map(formatar));
});

router.get("/vagas/:id", async (req, res) => {
  res.json(formatar(await buscarVaga(idValido(req.params.id))));
});

router.get("/vagas/:id/eventos", async (req, res) => {
  const [eventos] = await pool.query(
    `SELECT e.id, e.acao, e.detalhes, e.criado_em AS criadoEm, u.nome AS usuario
       FROM vagas_eventos e LEFT JOIN usuarios u ON u.id = e.usuario_id
      WHERE e.vaga_id = ? ORDER BY e.criado_em, e.id`,
    [idValido(req.params.id)],
  );
  res.json(eventos);
});

router.get("/vagas/:id/imagem", async (req, res) => {
  const [[vaga]] = await pool.query("SELECT imagem, imagem_tipo FROM vagas WHERE id = ?", [
    idValido(req.params.id),
  ]);
  if (!vaga?.imagem) throw new ErroHttp(404, "Imagem não encontrada.");
  res.set("Content-Type", vaga.imagem_tipo || "image/webp");
  res.set("Cache-Control", "private, max-age=86400");
  res.send(vaga.imagem);
});

router.post("/vagas", uploadImagem, async (req, res) => {
  let vaga;
  try {
    const campos = await lerCampos(req.body);

    let imagem = req.file ? await processarImagem(req.file.buffer) : null;
    // "Usar como modelo" no histórico: reaproveita a imagem da vaga de origem.
    if (!imagem && req.body.copiarImagemDe) {
      const [[origem]] = await pool.query("SELECT imagem FROM vagas WHERE id = ?", [
        idValido(req.body.copiarImagemDe),
      ]);
      imagem = origem?.imagem || null;
    }

    const id = await comTransacao(async (conn) => {
      const [r] = await conn.query(
        `INSERT INTO vagas (titulo, unidade_id, descricao, imagem, imagem_tipo, expira_em, criado_por)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          campos.titulo, campos.unidadeId, campos.descricao,
          imagem, imagem ? "image/webp" : null, campos.expiraEm, req.usuario.id,
        ],
      );
      await registrarEvento(conn, r.insertId, "criada", req.usuario.id);
      return r.insertId;
    });

    vaga = await buscarVaga(id);
  } catch (erro) {
    // Erros de preenchimento (4xx) já aparecem na tela para quem cadastrou;
    // o suporte só recebe as falhas do sistema (banco, imagem, servidor).
    if (!(erro instanceof ErroHttp) || erro.status >= 500) {
      notificarSuporte({
        sucesso: false,
        titulo: "Falha ao cadastrar vaga",
        detalhes: [
          ["Vaga", String(req.body?.titulo || "(sem nome)").slice(0, 120)],
          ["Usuário", req.usuario?.nome || "desconhecido"],
          ["O que aconteceu", "A vaga NÃO foi cadastrada e o usuário viu uma mensagem de erro."],
        ],
        erro,
      });
    }
    throw erro;
  }

  notificarSuporte({
    sucesso: true,
    titulo: "Vaga cadastrada",
    detalhes: [
      ["Vaga", vaga.titulo],
      ["Unidade", vaga.unidade],
      ["Prazo", vaga.expira_em ? dataHoraBrasilia(vaga.expira_em) : "Sem prazo"],
      ["Cadastrada por", vaga.criado_por],
    ],
  });

  res.status(201).json(formatar(vaga));
});

router.put("/vagas/:id", uploadImagem, async (req, res) => {
  const id = idValido(req.params.id);
  const campos = await lerCampos(req.body);
  const novaImagem = req.file ? await processarImagem(req.file.buffer) : null;
  const removerImagem = req.body.removerImagem === "1";

  await comTransacao(async (conn) => {
    const [[atual]] = await conn.query(
      "SELECT titulo, unidade_id, descricao, expira_em, status, imagem IS NOT NULL AS tem_imagem FROM vagas WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!atual) throw new ErroHttp(404, "Vaga não encontrada.");
    if (atual.status !== "aberta") throw new ErroHttp(409, "Só é possível editar vagas abertas.");

    const mudou = [];
    if (atual.titulo !== campos.titulo) mudou.push("nome");
    if (atual.unidade_id !== campos.unidadeId) mudou.push("unidade");
    if (atual.descricao !== campos.descricao) mudou.push("descrição");
    if ((atual.expira_em?.getTime() ?? null) !== (campos.expiraEm?.getTime() ?? null)) mudou.push("prazo");
    if (novaImagem || (removerImagem && atual.tem_imagem)) mudou.push("imagem");
    if (!mudou.length) return;

    const sets = ["titulo = ?", "unidade_id = ?", "descricao = ?", "expira_em = ?",
      "atualizado_em = UTC_TIMESTAMP()", "atualizado_por = ?"];
    const valores = [campos.titulo, campos.unidadeId, campos.descricao, campos.expiraEm, req.usuario.id];
    if (novaImagem) {
      sets.push("imagem = ?", "imagem_tipo = 'image/webp'");
      valores.push(novaImagem);
    } else if (removerImagem) {
      sets.push("imagem = NULL", "imagem_tipo = NULL");
    }
    await conn.query(`UPDATE vagas SET ${sets.join(", ")} WHERE id = ?`, [...valores, id]);
    await registrarEvento(conn, id, "editada", req.usuario.id, `Alterado: ${mudou.join(", ")}`);
  });

  res.json(formatar(await buscarVaga(id)));
});

// Excluir tira a vaga do site, mas ela continua no histórico.
router.delete("/vagas/:id", async (req, res) => {
  const id = idValido(req.params.id);
  await comTransacao(async (conn) => {
    const [[atual]] = await conn.query("SELECT status FROM vagas WHERE id = ? FOR UPDATE", [id]);
    if (!atual) throw new ErroHttp(404, "Vaga não encontrada.");
    if (atual.status !== "aberta") throw new ErroHttp(409, "Esta vaga já foi encerrada.");
    await conn.query(
      "UPDATE vagas SET status = 'excluida', encerrado_em = UTC_TIMESTAMP(), encerrado_por = ? WHERE id = ?",
      [req.usuario.id, id],
    );
    await registrarEvento(conn, id, "excluida", req.usuario.id);
  });
  res.json({ ok: true });
});

export default router;
