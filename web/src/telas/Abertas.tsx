import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Clock, Infinity as InfinityIcon, Loader2, MapPin, Pencil, Plus, Trash2, CalendarPlus } from "lucide-react";
import { api } from "../api";
import type { Vaga } from "../tipos";
import { useAviso } from "../components/Avisos";
import Modal from "../components/Modal";
import VagaCard from "../components/VagaCard";
import BotaoCandidatar from "../components/BotaoCandidatar";
import { dataHora, msRestantes, tempoRestante, useAgora } from "../tempo";

const DIA = 86_400_000;

const Contagem = ({ expiraEm, agora }: { expiraEm: string | null; agora: number }) => {
  if (!expiraEm) {
    return (
      <span className="etiqueta border-foreground/20 text-foreground/70">
        <InfinityIcon size={13} /> Sem prazo
      </span>
    );
  }
  const urgente = msRestantes(expiraEm, agora) < DIA;
  return (
    <span
      className={`etiqueta ${urgente ? "border-brand bg-brand text-brand-foreground" : "border-brand/40 text-brand"}`}
      title={`Sai do site em ${dataHora(expiraEm)}`}
    >
      <Clock size={13} /> Sai do site em {tempoRestante(expiraEm, agora)}
    </span>
  );
};

type Props = {
  aoEditar: (id: number) => void;
  aoNova: () => void;
  aoMudarTotal: (n: number) => void;
};

const Abertas = ({ aoEditar, aoNova, aoMudarTotal }: Props) => {
  const avisar = useAviso();
  const agora = useAgora(1000);
  const [vagas, setVagas] = useState<Vaga[] | null>(null);
  const [expandida, setExpandida] = useState<number | null>(null);
  const [excluir, setExcluir] = useState<Vaga | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const recarregando = useRef(false);

  const carregar = useCallback(async () => {
    if (recarregando.current) return;
    recarregando.current = true;
    try {
      const lista = await api.vagasAbertas();
      setVagas(lista);
      aoMudarTotal(lista.length);
    } catch (err) {
      avisar(err instanceof Error ? err.message : "Erro ao carregar as vagas.", "erro");
    } finally {
      recarregando.current = false;
    }
  }, [avisar, aoMudarTotal]);

  // Atualiza a cada minuto (outra pessoa pode ter mexido) e assim que um prazo acaba.
  useEffect(() => {
    carregar();
    const id = window.setInterval(carregar, 60_000);
    return () => window.clearInterval(id);
  }, [carregar]);

  const venceuAgora = vagas?.some((v) => v.expiraEm && msRestantes(v.expiraEm, agora) <= 0);
  useEffect(() => {
    if (venceuAgora) carregar();
  }, [venceuAgora, carregar]);

  const confirmarExclusao = async () => {
    if (!excluir) return;
    setExcluindo(true);
    try {
      await api.excluir(excluir.id);
      avisar(`“${excluir.titulo}” foi excluída e saiu do site.`);
      setExcluir(null);
      setExpandida(null);
      await carregar();
    } catch (err) {
      avisar(err instanceof Error ? err.message : "Não foi possível excluir.", "erro");
    } finally {
      setExcluindo(false);
    }
  };

  if (!vagas) {
    return (
      <div className="flex items-center gap-3 py-20 text-foreground/50">
        <Loader2 size={18} className="animate-spin" /> Carregando…
      </div>
    );
  }

  if (vagas.length === 0) {
    return (
      <div className="border border-dashed border-foreground/25 px-6 py-20 text-center">
        <p className="text-lg mb-2">Nenhuma vaga aberta no momento.</p>
        <p className="text-foreground/60 mb-8">Enquanto não houver vagas, a seção não aparece no site.</p>
        <button type="button" className="btn-brand" onClick={aoNova}>
          <Plus size={14} /> Cadastrar vaga
        </button>
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
        {vagas.map((vaga) => {
          const aberta = expandida === vaga.id;
          return (
            <li key={vaga.id} className={aberta ? "bg-surface" : ""}>
              <button
                type="button"
                onClick={() => setExpandida(aberta ? null : vaga.id)}
                aria-expanded={aberta}
                className="flex w-full items-center gap-5 px-2 py-5 text-left transition-colors hover:bg-surface sm:px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
              >
                <div className="hidden h-16 w-20 shrink-0 overflow-hidden bg-gradient-brand sm:block">
                  {vaga.imagemUrl && <img src={vaga.imagemUrl} alt="" className="size-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="eyebrow text-brand mb-1 truncate">{vaga.unidade}</div>
                  <div className="font-bold text-lg leading-snug break-words">{vaga.titulo}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="etiqueta border-foreground/20 text-foreground/70">
                      <CalendarPlus size={13} /> Criada em {dataHora(vaga.criadoEm)} por {vaga.criadoPor}
                    </span>
                    <Contagem expiraEm={vaga.expiraEm} agora={agora} />
                  </div>
                </div>
                <ChevronDown
                  size={20}
                  className={`shrink-0 text-foreground/40 transition-transform ${aberta ? "rotate-180" : ""}`}
                />
              </button>

              {aberta && (
                <div className="grid gap-10 px-2 pb-10 pt-4 sm:px-4 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="eyebrow text-foreground/50 mb-4">Como aparece no site</div>
                    <div className="max-w-sm">
                      <VagaCard vaga={vaga} acao={<BotaoCandidatar />} />
                    </div>
                  </div>
                  <div className="space-y-8 lg:col-span-7">
                    <dl className="grid gap-6 sm:grid-cols-2">
                      <div>
                        <dt className="rotulo">Unidade</dt>
                        <dd>{vaga.unidade}</dd>
                        <dd className="mt-1 flex items-start gap-1.5 text-sm text-foreground/60">
                          <MapPin size={13} className="mt-0.5 shrink-0" /> {vaga.endereco} · {vaga.cidade}
                        </dd>
                      </div>
                      <div>
                        <dt className="rotulo">Prazo</dt>
                        <dd>{vaga.expiraEm ? `Até ${dataHora(vaga.expiraEm)}` : "Sem prazo"}</dd>
                        {vaga.expiraEm && (
                          <dd className="mt-1 text-sm text-foreground/60">
                            Faltam {tempoRestante(vaga.expiraEm, agora)}
                          </dd>
                        )}
                      </div>
                      <div>
                        <dt className="rotulo">Criada</dt>
                        <dd>
                          {dataHora(vaga.criadoEm)} · {vaga.criadoPor}
                        </dd>
                      </div>
                      {vaga.atualizadoEm && (
                        <div>
                          <dt className="rotulo">Última edição</dt>
                          <dd>
                            {dataHora(vaga.atualizadoEm)} · {vaga.atualizadoPor}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <div>
                      <div className="rotulo">Descrição</div>
                      <p className="whitespace-pre-line break-words leading-relaxed text-foreground/80">
                        {vaga.descricao}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 border-t border-foreground/10 pt-6">
                      <button type="button" className="btn-contorno" onClick={() => aoEditar(vaga.id)}>
                        <Pencil size={14} /> Editar
                      </button>
                      <button type="button" className="btn-perigo" onClick={() => setExcluir(vaga)}>
                        <Trash2 size={14} /> Excluir
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {excluir && (
        <Modal
          titulo="Excluir vaga"
          aoFechar={() => !excluindo && setExcluir(null)}
          rodape={
            <>
              <button type="button" className="btn-contorno" disabled={excluindo} onClick={() => setExcluir(null)}>
                Cancelar
              </button>
              <button type="button" className="btn-brand" disabled={excluindo} onClick={confirmarExclusao}>
                {excluindo && <Loader2 size={14} className="animate-spin" />} Excluir vaga
              </button>
            </>
          }
        >
          <p className="mb-3">
            Excluir <b>{excluir.titulo}</b> ({excluir.unidade})?
          </p>
          <p className="text-sm text-foreground/60">
            Ela sai do site na hora. O registro continua na tela de Histórico.
          </p>
        </Modal>
      )}
    </>
  );
};

export default Abertas;
