import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { CalendarClock, ImagePlus, Infinity as InfinityIcon, Loader2, Trash2, Eye } from "lucide-react";
import { api } from "../api";
import type { Unidade, Vaga } from "../tipos";
import { useAviso } from "../components/Avisos";
import Modal from "../components/Modal";
import VagaCard from "../components/VagaCard";
import VagasSecao from "../components/VagasSecao";
import BotaoCandidatar from "../components/BotaoCandidatar";
import { dataHora, daquiDias, paraInputLocal } from "../tempo";

const LIMITE_MB = 10;
const ATALHOS_DIAS = [7, 15, 30, 60];

type Props = {
  /** Editar uma vaga aberta. */
  vagaId?: number;
  /** "Usar como modelo": começa uma vaga nova com os dados de outra. */
  modeloId?: number;
  aoConcluir: () => void;
};

const FormVaga = ({ vagaId, modeloId, aoConcluir }: Props) => {
  const avisar = useAviso();
  const editando = vagaId !== undefined;

  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [outrasAbertas, setOutrasAbertas] = useState<Vaga[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [titulo, setTitulo] = useState("");
  const [unidadeId, setUnidadeId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [comPrazo, setComPrazo] = useState(false);
  const [prazo, setPrazo] = useState(() => paraInputLocal(daquiDias(30)));

  const [arquivo, setArquivo] = useState<File | null>(null);
  const [imagemExistente, setImagemExistente] = useState<string | null>(null);
  const [removerImagem, setRemoverImagem] = useState(false);
  const inputImagemRef = useRef<HTMLInputElement>(null);

  const [erros, setErros] = useState<string[]>([]);
  const [revisando, setRevisando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Carrega unidades, as outras vagas abertas (para a pré-visualização) e,
  // se for edição ou modelo, os dados da vaga.
  useEffect(() => {
    let ativo = true;
    const origem = vagaId ?? modeloId;
    Promise.all([api.unidades(), api.vagasAbertas(), origem ? api.vaga(origem) : Promise.resolve(null)])
      .then(([us, abertas, vaga]) => {
        if (!ativo) return;
        setUnidades(us);
        setOutrasAbertas(abertas.filter((v) => v.id !== vagaId));
        if (vaga) {
          setTitulo(vaga.titulo);
          setUnidadeId(String(vaga.unidadeId));
          setDescricao(vaga.descricao);
          setImagemExistente(vaga.imagemUrl);
          if (editando && vaga.expiraEm) {
            setComPrazo(true);
            setPrazo(paraInputLocal(new Date(vaga.expiraEm)));
          }
        }
      })
      .catch((err) => avisar(err.message, "erro"))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [vagaId, modeloId, editando, avisar]);

  const urlArquivo = useMemo(() => (arquivo ? URL.createObjectURL(arquivo) : null), [arquivo]);
  useEffect(() => () => {
    if (urlArquivo) URL.revokeObjectURL(urlArquivo);
  }, [urlArquivo]);

  const imagemUrl = urlArquivo ?? (removerImagem ? null : imagemExistente);
  const unidade = unidades.find((u) => String(u.id) === unidadeId);

  const previa = {
    id: "previa",
    titulo: titulo.trim(),
    unidade: unidade?.nome ?? "",
    endereco: unidade?.endereco ?? "",
    cidade: unidade?.cidade ?? "",
    descricao: descricao.trim(),
    imagemUrl,
  };

  const escolherArquivo = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return avisar("Escolha um arquivo de imagem (JPG, PNG ou WebP).", "erro");
    if (f.size > LIMITE_MB * 1024 * 1024) return avisar(`A imagem passa de ${LIMITE_MB} MB.`, "erro");
    setArquivo(f);
    setRemoverImagem(false);
  };

  const tirarImagem = () => {
    setArquivo(null);
    setRemoverImagem(true);
    if (inputImagemRef.current) inputImagemRef.current.value = "";
  };

  const validar = () => {
    const lista: string[] = [];
    if (titulo.trim().length < 3) lista.push("Informe o nome da vaga (mínimo de 3 caracteres).");
    if (!unidade) lista.push("Escolha a unidade.");
    if (descricao.trim().length < 10) lista.push("Escreva a descrição da vaga (mínimo de 10 caracteres).");
    if (comPrazo) {
      const d = new Date(prazo);
      if (!prazo || Number.isNaN(d.getTime())) lista.push("Informe a data de encerramento.");
      else if (d.getTime() < Date.now() + 60_000) lista.push("A data de encerramento precisa estar no futuro.");
    }
    setErros(lista);
    return lista.length === 0;
  };

  const revisar = (e: FormEvent) => {
    e.preventDefault();
    if (validar()) setRevisando(true);
  };

  const salvar = async () => {
    const dados = new FormData();
    dados.set("titulo", titulo.trim());
    dados.set("unidadeId", unidadeId);
    dados.set("descricao", descricao.trim());
    dados.set("expiraEm", comPrazo ? new Date(prazo).toISOString() : "");
    if (arquivo) dados.set("imagem", arquivo);
    if (editando && removerImagem) dados.set("removerImagem", "1");
    if (!editando && modeloId && !arquivo && !removerImagem && imagemExistente) {
      dados.set("copiarImagemDe", String(modeloId));
    }

    setSalvando(true);
    try {
      if (vagaId !== undefined) {
        await api.editar(vagaId, dados);
        avisar("Alterações salvas. O site já mostra a versão nova.");
      } else {
        await api.criar(dados);
        avisar("Vaga publicada. Ela já aparece no site.");
      }
      setRevisando(false);
      aoConcluir();
    } catch (err) {
      avisar(err instanceof Error ? err.message : "Não foi possível salvar.", "erro");
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <div className="flex items-center gap-3 py-20 text-foreground/50">
        <Loader2 size={18} className="animate-spin" /> Carregando…
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <form onSubmit={revisar} noValidate className="space-y-10 lg:col-span-7">
        <div>
          <label htmlFor="titulo" className="rotulo">
            Nome da vaga *
          </label>
          <input
            id="titulo"
            className="campo"
            value={titulo}
            maxLength={120}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex.: Frentista, Atendente de loja, Motorista"
          />
        </div>

        <div>
          <label htmlFor="unidade" className="rotulo">
            Unidade *
          </label>
          <select id="unidade" className="campo" value={unidadeId} onChange={(e) => setUnidadeId(e.target.value)}>
            <option value="">Selecione a unidade…</option>
            {unidades.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
          {unidade && (
            <p className="mt-3 text-sm text-foreground/60">
              Endereço mostrado na vaga: {unidade.endereco} · {unidade.cidade}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="descricao" className="rotulo">
            Descrição *
          </label>
          <textarea
            id="descricao"
            className="campo resize-y"
            rows={8}
            maxLength={4000}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder={"Atividades, requisitos, horário, benefícios…\nAs quebras de linha aparecem no site."}
          />
          <p className="mt-2 text-right text-xs text-foreground/40">{descricao.length} / 4000</p>
        </div>

        <div>
          <span className="rotulo">Imagem</span>
          {imagemUrl ? (
            <div className="flex flex-wrap items-center gap-5 border border-foreground/20 p-4">
              <img src={imagemUrl} alt="" className="h-24 w-32 object-cover" />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn-contorno" onClick={() => inputImagemRef.current?.click()}>
                  <ImagePlus size={14} /> Trocar
                </button>
                <button type="button" className="btn-contorno" onClick={tirarImagem}>
                  <Trash2 size={14} /> Remover
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputImagemRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                escolherArquivo(e.dataTransfer.files[0]);
              }}
              className="flex w-full flex-col items-center gap-3 border border-dashed border-foreground/30 px-6 py-10 text-center transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <ImagePlus size={28} className="text-brand" />
              <span className="text-lg">Clique ou arraste uma imagem aqui</span>
              <span className="text-sm text-foreground/50">
                JPG, PNG ou WebP até {LIMITE_MB} MB. Formato vertical 4:5 (ex.: 1080×1350 px, como post do Instagram) ocupa o card inteiro. Sem imagem, o card usa o
                fundo vermelho da marca.
              </span>
            </button>
          )}
          <input
            ref={inputImagemRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => escolherArquivo(e.target.files?.[0])}
          />
        </div>

        <fieldset>
          <legend className="rotulo">Tempo da vaga no site</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 border px-4 py-4 transition-colors ${
                !comPrazo ? "border-brand" : "border-foreground/15 hover:border-brand"
              }`}
            >
              <input
                type="radio"
                name="prazo"
                checked={!comPrazo}
                onChange={() => setComPrazo(false)}
                className="mt-1 size-4 accent-[hsl(var(--brand))]"
              />
              <span>
                <span className="flex items-center gap-2 font-bold">
                  <InfinityIcon size={16} className="text-brand" /> Sem prazo
                </span>
                <span className="text-sm text-foreground/60">Fica no site até alguém excluir.</span>
              </span>
            </label>
            <label
              className={`flex cursor-pointer items-start gap-3 border px-4 py-4 transition-colors ${
                comPrazo ? "border-brand" : "border-foreground/15 hover:border-brand"
              }`}
            >
              <input
                type="radio"
                name="prazo"
                checked={comPrazo}
                onChange={() => setComPrazo(true)}
                className="mt-1 size-4 accent-[hsl(var(--brand))]"
              />
              <span>
                <span className="flex items-center gap-2 font-bold">
                  <CalendarClock size={16} className="text-brand" /> Com data de encerramento
                </span>
                <span className="text-sm text-foreground/60">Sai do site sozinha na data escolhida.</span>
              </span>
            </label>
          </div>

          {comPrazo && (
            <div className="mt-6 space-y-4">
              <label htmlFor="prazo-data" className="rotulo">
                Encerrar em
              </label>
              <input
                id="prazo-data"
                type="datetime-local"
                className="campo max-w-xs"
                value={prazo}
                min={paraInputLocal(new Date())}
                onChange={(e) => setPrazo(e.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                {ATALHOS_DIAS.map((dias) => (
                  <button
                    key={dias}
                    type="button"
                    onClick={() => setPrazo(paraInputLocal(daquiDias(dias)))}
                    className="etiqueta border-foreground/20 hover:border-brand hover:text-brand"
                  >
                    + {dias} dias
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="mt-4 text-sm text-foreground/50">O prazo aparece só aqui no portal. O site não mostra.</p>
        </fieldset>

        {erros.length > 0 && (
          <ul role="alert" className="space-y-1 border-l-4 border-brand bg-brand/5 px-5 py-4 text-sm text-brand">
            {erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-3 border-t border-foreground/10 pt-8">
          <button type="submit" className="btn-brand py-4">
            <Eye size={14} /> {editando ? "Revisar e salvar" : "Revisar e publicar"}
          </button>
          {(editando || modeloId) && (
            <button type="button" className="btn-contorno py-4" onClick={aoConcluir}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <aside className="lg:col-span-5">
        <div className="lg:sticky lg:top-28">
          <div className="eyebrow text-foreground/50 mb-4">Pré-visualização do card</div>
          <div className="max-w-sm">
            <VagaCard vaga={previa} acao={<BotaoCandidatar />} />
          </div>
        </div>
      </aside>

      {revisando && (
        <Modal
          titulo={editando ? "Revisar alterações" : "Revisar antes de publicar"}
          largura="xl"
          aoFechar={() => !salvando && setRevisando(false)}
          rodape={
            <>
              <button type="button" className="btn-contorno" disabled={salvando} onClick={() => setRevisando(false)}>
                Voltar e editar
              </button>
              <button type="button" className="btn-brand" disabled={salvando} onClick={salvar}>
                {salvando && <Loader2 size={14} className="animate-spin" />}
                {editando ? "Salvar alterações" : "Publicar vaga"}
              </button>
            </>
          }
        >
          <p className="mb-6 flex flex-wrap items-center gap-2 text-sm text-foreground/70">
            Assim a vaga vai aparecer na página <b>/contato</b> do site
            {outrasAbertas.length > 0 && <>, junto com as outras {outrasAbertas.length} vaga(s) abertas</>}.
            <span className="etiqueta border-foreground/20">
              {comPrazo ? `Sai do site em ${dataHora(new Date(prazo))}` : "Sem prazo"}
            </span>
          </p>
          <div className="bg-surface-elevated px-6 py-16 sm:px-12">
            <VagasSecao vagas={[previa, ...outrasAbertas]} acao={() => <BotaoCandidatar />} />
          </div>
        </Modal>
      )}
    </div>
  );
};

export default FormVaga;
