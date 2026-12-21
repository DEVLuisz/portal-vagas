import type { Evento, Unidade, Usuario, Vaga } from "./tipos";

export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export const EVENTO_SESSAO_EXPIRADA = "portal:sessao-expirada";

const requisicao = async <T>(url: string, opcoes: RequestInit = {}): Promise<T> => {
  const json = opcoes.body && !(opcoes.body instanceof FormData);
  let res: Response;
  try {
    res = await fetch(url, {
      ...opcoes,
      credentials: "same-origin",
      headers: {
        "x-portal": "1",
        ...(json ? { "Content-Type": "application/json" } : {}),
        ...opcoes.headers,
      },
    });
  } catch {
    throw new ErroApi(0, "Sem conexão com o servidor do portal.");
  }
  const dados = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !url.endsWith("/login")) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }
    throw new ErroApi(res.status, dados?.mensagem || "Erro ao falar com o servidor.");
  }
  return dados as T;
};

export const api = {
  eu: () => requisicao<Usuario>("/api/eu"),
  login: (login: string, senha: string) =>
    requisicao<Usuario>("/api/login", { method: "POST", body: JSON.stringify({ login, senha }) }),
  logout: () => requisicao("/api/logout", { method: "POST" }),
  trocarSenha: (atual: string, nova: string) =>
    requisicao("/api/senha", { method: "POST", body: JSON.stringify({ atual, nova }) }),

  unidades: () => requisicao<Unidade[]>("/api/unidades"),
  vagasAbertas: () => requisicao<Vaga[]>("/api/vagas"),
  todasVagas: () => requisicao<Vaga[]>("/api/vagas?situacao=todas"),
  vaga: (id: number) => requisicao<Vaga>(`/api/vagas/${id}`),
  eventos: (id: number) => requisicao<Evento[]>(`/api/vagas/${id}/eventos`),
  criar: (dados: FormData) => requisicao<Vaga>("/api/vagas", { method: "POST", body: dados }),
  editar: (id: number, dados: FormData) =>
    requisicao<Vaga>(`/api/vagas/${id}`, { method: "PUT", body: dados }),
  excluir: (id: number) => requisicao(`/api/vagas/${id}`, { method: "DELETE" }),
};
