export type Usuario = { id: number; login: string; nome: string };

export type Unidade = { id: number; nome: string; endereco: string; cidade: string };

export type StatusVaga = "aberta" | "expirada" | "excluida";

export type Vaga = {
  id: number;
  titulo: string;
  unidadeId: number;
  unidade: string;
  endereco: string;
  cidade: string;
  descricao: string;
  imagemUrl: string | null;
  expiraEm: string | null;
  status: StatusVaga;
  criadoEm: string;
  criadoPor: string;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
  encerradoEm: string | null;
  encerradoPor: string | null;
};

export type Evento = {
  id: number;
  acao: "criada" | "editada" | "excluida" | "expirada";
  detalhes: string | null;
  criadoEm: string;
  usuario: string | null;
};
