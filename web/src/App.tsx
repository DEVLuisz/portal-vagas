import { useCallback, useEffect, useState } from "react";
import { History, KeyRound, ListChecks, Loader2, LogOut, Plus } from "lucide-react";
import { api, EVENTO_SESSAO_EXPIRADA } from "./api";
import type { Usuario } from "./tipos";
import { useAviso } from "./components/Avisos";
import TrocarSenha from "./components/TrocarSenha";
import Login from "./telas/Login";
import FormVaga from "./telas/FormVaga";
import Abertas from "./telas/Abertas";
import Historico from "./telas/Historico";

// Rotas pelo "#" do endereço: #/nova, #/abertas, #/historico,
// #/editar/12 e #/nova/modelo/12. Assim o F5 e o voltar do navegador funcionam.
type Rota =
  | { tela: "nova"; modeloId?: number }
  | { tela: "editar"; id: number }
  | { tela: "abertas" }
  | { tela: "historico" };

const lerRota = (): Rota => {
  const partes = window.location.hash.replace(/^#\/?/, "").split("/");
  const id = Number(partes[partes.length - 1]);
  if (partes[0] === "editar" && id > 0) return { tela: "editar", id };
  if (partes[0] === "nova" && partes[1] === "modelo" && id > 0) return { tela: "nova", modeloId: id };
  if (partes[0] === "nova") return { tela: "nova" };
  if (partes[0] === "historico") return { tela: "historico" };
  return { tela: "abertas" };
};

const ir = (hash: string) => {
  window.location.hash = hash;
};

const TITULOS = {
  nova: { eyebrow: "Cadastro", titulo: "Nova vaga" },
  editar: { eyebrow: "Edição", titulo: "Editar vaga" },
  abertas: { eyebrow: "No site agora", titulo: "Vagas abertas" },
  historico: { eyebrow: "Registro", titulo: "Histórico de vagas" },
};

const App = () => {
  const avisar = useAviso();
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(undefined);
  const [rota, setRota] = useState<Rota>(lerRota);
  const [totalAbertas, setTotalAbertas] = useState<number | null>(null);
  const [trocandoSenha, setTrocandoSenha] = useState(false);

  useEffect(() => {
    api
      .eu()
      .then(setUsuario)
      .catch(() => setUsuario(null));
    const sessaoExpirada = () => {
      setUsuario((u) => {
        if (u) avisar("Sua sessão expirou. Entre novamente.", "erro");
        return null;
      });
    };
    const mudouHash = () => {
      setRota(lerRota());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, sessaoExpirada);
    window.addEventListener("hashchange", mudouHash);
    return () => {
      window.removeEventListener(EVENTO_SESSAO_EXPIRADA, sessaoExpirada);
      window.removeEventListener("hashchange", mudouHash);
    };
  }, [avisar]);

  useEffect(() => {
    if (usuario) api.vagasAbertas().then((v) => setTotalAbertas(v.length)).catch(() => {});
  }, [usuario, rota]);

  const sair = async () => {
    await api.logout().catch(() => {});
    setUsuario(null);
  };

  const irParaAbertas = useCallback(() => ir("/abertas"), []);

  if (usuario === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-carbon text-carbon-foreground">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  if (!usuario) return <Login aoEntrar={setUsuario} />;

  const abas = [
    { tela: "nova", hash: "/nova", rotulo: "Nova vaga", icone: Plus },
    { tela: "abertas", hash: "/abertas", rotulo: "Vagas abertas", icone: ListChecks, total: totalAbertas },
    { tela: "historico", hash: "/historico", rotulo: "Histórico", icone: History },
  ] as const;

  const titulo = TITULOS[rota.tela];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-carbon text-carbon-foreground">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-4 md:px-10">
          <div className="flex items-center gap-4">
            <div className="h-8 w-1 bg-brand" />
            <div>
              <div className="eyebrow text-[10px] text-carbon-foreground/50">Grupo Ravanello</div>
              <div className="font-bold leading-tight">Portal de Vagas</div>
            </div>
          </div>

          <nav className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto" aria-label="Telas">
            {abas.map((aba) => {
              const ativa = rota.tela === aba.tela || (rota.tela === "editar" && aba.tela === "abertas");
              const Icone = aba.icone;
              return (
                <a
                  key={aba.tela}
                  href={`#${aba.hash}`}
                  aria-current={ativa ? "page" : undefined}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm transition-colors ${
                    ativa
                      ? "border-brand text-carbon-foreground"
                      : "border-transparent text-carbon-foreground/60 hover:text-carbon-foreground"
                  }`}
                >
                  <Icone size={16} />
                  {aba.rotulo}
                  {"total" in aba && aba.total !== null && (
                    <span className="min-w-6 bg-brand px-1.5 text-center text-xs leading-5 text-brand-foreground">
                      {aba.total}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-carbon-foreground/60 sm:inline">
              Olá, <b className="text-carbon-foreground">{usuario.nome}</b>
            </span>
            <button
              type="button"
              onClick={() => setTrocandoSenha(true)}
              className="p-2 text-carbon-foreground/60 hover:text-carbon-foreground"
              title="Trocar senha"
              aria-label="Trocar senha"
            >
              <KeyRound size={18} />
            </button>
            <button
              type="button"
              onClick={sair}
              className="inline-flex items-center gap-2 p-2 text-carbon-foreground/60 hover:text-carbon-foreground"
            >
              <LogOut size={18} /> Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-12 md:px-10 md:py-16">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-4 mb-4">
              <div className="h-px w-12 bg-brand" />
              <span className="eyebrow text-brand">{titulo.eyebrow}</span>
            </div>
            <h1 className="titulo-tela">{titulo.titulo}</h1>
          </div>
          {rota.tela === "abertas" && (
            <a href="#/nova" className="btn-brand">
              <Plus size={14} /> Nova vaga
            </a>
          )}
        </div>

        {rota.tela === "nova" && (
          <FormVaga key={`nova-${rota.modeloId ?? ""}`} modeloId={rota.modeloId} aoConcluir={irParaAbertas} />
        )}
        {rota.tela === "editar" && <FormVaga key={`editar-${rota.id}`} vagaId={rota.id} aoConcluir={irParaAbertas} />}
        {rota.tela === "abertas" && (
          <Abertas
            aoEditar={(id) => ir(`/editar/${id}`)}
            aoNova={() => ir("/nova")}
            aoMudarTotal={setTotalAbertas}
          />
        )}
        {rota.tela === "historico" && (
          <Historico aoEditar={(id) => ir(`/editar/${id}`)} aoModelo={(id) => ir(`/nova/modelo/${id}`)} />
        )}
      </main>

      {trocandoSenha && <TrocarSenha aoFechar={() => setTrocandoSenha(false)} />}
    </div>
  );
};

export default App;
