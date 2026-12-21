import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Copy, Loader2, Pencil, Search } from "lucide-react";
import { api } from "../api";
import type { Evento, StatusVaga, Vaga } from "../tipos";
import { useAviso } from "../components/Avisos";
import { data, dataHora } from "../tempo";

type Filtro = "todas" | StatusVaga;

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "aberta", rotulo: "Abertas" },
  { valor: "expirada", rotulo: "Expiradas" },
  { valor: "excluida", rotulo: "Excluídas" },
];

const STATUS: Record<StatusVaga, { rotulo: string; classe: string }> = {
  aberta: { rotulo: "Aberta", classe: "border-ok text-ok" },
  expirada: { rotulo: "Expirada", classe: "border-foreground/30 text-foreground/60" },
  excluida: { rotulo: "Excluída", classe: "border-brand/50 text-brand" },
};

const ACOES: Record<Evento["acao"], string> = {
  criada: "Criada",
  editada: "Editada",
  excluida: "Excluída",
  expirada: "Expirou (prazo encerrado)",
};

// Uma vaga com status "aberta" cujo prazo já passou conta como expirada
// (a rotina do servidor atualiza o status em até 30 s).
const statusReal = (v: Vaga): StatusVaga =>
  v.status === "aberta" && v.expiraEm && new Date(v.expiraEm).getTime() <= Date.now() ? "expirada" : v.status;

const Linha = ({ vaga, aoEditar, aoModelo }: { vaga: Vaga; aoEditar: () => void; aoModelo: () => void }) => {
  const avisar = useAviso();
  const [aberta, setAberta] = useState(false);
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  const status = statusReal(vaga);

  useEffect(() => {
    if (!aberta || eventos) return;
    api
      .eventos(vaga.id)
      .then(setEventos)
      .catch((err) => avisar(err.message, "erro"));
  }, [aberta, eventos, vaga.id, avisar]);

  return (
    <li className={aberta ? "bg-surface" : ""}>
      <button
        type="button"
        onClick={() => setAberta((a) => !a)}
        aria-expanded={aberta}
        className="grid w-full grid-cols-[1fr_auto] items-center gap-4 px-2 py-4 text-left transition-colors hover:bg-surface sm:px-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_7rem_minmax(0,1.3fr)_auto] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
      >
        <div className="min-w-0">
          <div className="font-bold break-words">{vaga.titulo}</div>
          <div className="text-sm text-foreground/60 md:hidden">{vaga.unidade}</div>
        </div>
        <div className="hidden min-w-0 text-sm text-foreground/70 md:block">{vaga.unidade}</div>
        <div className="hidden md:block">
          <span className={`etiqueta ${STATUS[status].classe}`}>{STATUS[status].rotulo}</span>
        </div>
        <div className="hidden text-sm text-foreground/70 md:block">
          {data(vaga.criadoEm)}
          {vaga.encerradoEm && <> → {data(vaga.encerradoEm)}</>}
          {status === "expirada" && !vaga.encerradoEm && vaga.expiraEm && <> → {data(vaga.expiraEm)}</>}
        </div>
        <ChevronDown size={18} className={`text-foreground/40 transition-transform ${aberta ? "rotate-180" : ""}`} />
      </button>

      {aberta && (
        <div className="grid gap-8 px-2 pb-8 pt-2 sm:px-4 lg:grid-cols-2">
          <div>
            <div className="rotulo">Linha do tempo</div>
            {!eventos ? (
              <Loader2 size={16} className="animate-spin text-foreground/40" />
            ) : (
              <ol className="space-y-4 border-l border-foreground/15 pl-5">
                {eventos.map((e) => (
                  <li key={e.id} className="relative">
                    <span
                      className={`absolute -left-[1.6rem] top-1.5 size-2.5 rounded-full ${
                        e.acao === "excluida" ? "bg-brand" : e.acao === "criada" ? "bg-ok" : "bg-foreground/40"
                      }`}
                    />
                    <div className="font-bold">
                      {ACOES[e.acao]}
                      {e.usuario && <span className="font-normal text-foreground/70"> por {e.usuario}</span>}
                    </div>
                    <div className="text-sm text-foreground/60">
                      {dataHora(e.criadoEm)}
                      {e.detalhes && e.acao !== "expirada" && <> · {e.detalhes}</>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="space-y-6">
            <div>
              <div className="rotulo">Descrição</div>
              <p className="line-clamp-6 whitespace-pre-line break-words text-foreground/80">{vaga.descricao}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {status === "aberta" && (
                <button type="button" className="btn-contorno" onClick={aoEditar}>
                  <Pencil size={14} /> Editar
                </button>
              )}
              <button type="button" className="btn-contorno" onClick={aoModelo}>
                <Copy size={14} /> Usar como modelo
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
};

type Props = { aoEditar: (id: number) => void; aoModelo: (id: number) => void };

const Historico = ({ aoEditar, aoModelo }: Props) => {
  const avisar = useAviso();
  const [vagas, setVagas] = useState<Vaga[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");

  useEffect(() => {
    api
      .todasVagas()
      .then(setVagas)
      .catch((err) => avisar(err.message, "erro"));
  }, [avisar]);

  const visiveis = useMemo(() => {
    const termo = busca
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
    return (vagas ?? []).filter((v) => {
      if (filtro !== "todas" && statusReal(v) !== filtro) return false;
      if (!termo) return true;
      const texto = `${v.titulo} ${v.unidade}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      return texto.includes(termo);
    });
  }, [vagas, filtro, busca]);

  const contagem = (f: Filtro) => (vagas ?? []).filter((v) => f === "todas" || statusReal(v) === f).length;

  if (!vagas) {
    return (
      <div className="flex items-center gap-3 py-20 text-foreground/50">
        <Loader2 size={18} className="animate-spin" /> Carregando…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por situação">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              onClick={() => setFiltro(f.valor)}
              aria-pressed={filtro === f.valor}
              className={`etiqueta px-4 py-2 transition-colors ${
                filtro === f.valor
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/20 hover:border-brand hover:text-brand"
              }`}
            >
              {f.rotulo} <span className="opacity-60">{contagem(f.valor)}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full max-w-xs">
          <span className="sr-only">Buscar por vaga ou unidade</span>
          <Search size={16} className="absolute left-0 top-1/2 -translate-y-1/2 text-foreground/40" />
          <input
            className="campo pl-7 text-base"
            placeholder="Buscar vaga ou unidade"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
      </div>

      {visiveis.length === 0 ? (
        <p className="border border-dashed border-foreground/25 px-6 py-16 text-center text-foreground/60">
          Nenhuma vaga encontrada.
        </p>
      ) : (
        <>
          <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_7rem_minmax(0,1.3fr)_auto] gap-4 px-4 eyebrow text-foreground/50 md:grid">
            <span>Vaga</span>
            <span>Unidade</span>
            <span>Situação</span>
            <span>Período</span>
            <span className="w-[18px]" />
          </div>
          <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
            {visiveis.map((v) => (
              <Linha key={v.id} vaga={v} aoEditar={() => aoEditar(v.id)} aoModelo={() => aoModelo(v.id)} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default Historico;
