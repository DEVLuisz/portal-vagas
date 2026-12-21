import { comTransacao } from "./db.js";

// Passa para "expirada" as vagas cujo prazo acabou e registra no histórico.
// O site já esconde a vaga no instante exato do prazo (filtra por expira_em);
// esta rotina só atualiza o status para o portal e o histórico.
export const expirarVagas = () =>
  comTransacao(async (conn) => {
    const [vencidas] = await conn.query(
      `SELECT id, expira_em FROM vagas
        WHERE status = 'aberta' AND expira_em IS NOT NULL AND expira_em <= UTC_TIMESTAMP()
        FOR UPDATE`,
    );
    for (const vaga of vencidas) {
      await conn.query(
        "UPDATE vagas SET status = 'expirada', encerrado_em = ?, encerrado_por = NULL WHERE id = ?",
        [vaga.expira_em, vaga.id],
      );
      await conn.query(
        "INSERT INTO vagas_eventos (vaga_id, acao, usuario_id, detalhes, criado_em) VALUES (?, 'expirada', NULL, 'Prazo encerrado', ?)",
        [vaga.id, vaga.expira_em],
      );
    }
    return vencidas.length;
  });

export const iniciarExpiracaoAutomatica = () => {
  const rodar = () =>
    expirarVagas()
      .then((n) => n && console.log(`${n} vaga(s) expirada(s) automaticamente.`))
      .catch((erro) => console.error("Falha ao expirar vagas:", erro.message));
  rodar();
  return setInterval(rodar, 30_000);
};
