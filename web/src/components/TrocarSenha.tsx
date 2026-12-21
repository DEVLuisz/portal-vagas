import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api";
import Modal from "./Modal";
import { useAviso } from "./Avisos";

const TrocarSenha = ({ aoFechar }: { aoFechar: () => void }) => {
  const avisar = useAviso();
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    if (nova.length < 8) return setErro("A nova senha precisa ter pelo menos 8 caracteres.");
    if (nova !== confirmacao) return setErro("A confirmação não é igual à nova senha.");
    setSalvando(true);
    try {
      await api.trocarSenha(atual, nova);
      avisar("Senha alterada.");
      aoFechar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível trocar a senha.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal titulo="Trocar senha" aoFechar={() => !salvando && aoFechar()}>
      <form onSubmit={salvar} className="space-y-8">
        <div>
          <label htmlFor="senha-atual" className="rotulo">
            Senha atual
          </label>
          <input
            id="senha-atual"
            type="password"
            className="campo"
            autoComplete="current-password"
            value={atual}
            onChange={(e) => setAtual(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="senha-nova" className="rotulo">
            Nova senha (mínimo 8 caracteres)
          </label>
          <input
            id="senha-nova"
            type="password"
            className="campo"
            autoComplete="new-password"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="senha-confirmar" className="rotulo">
            Repita a nova senha
          </label>
          <input
            id="senha-confirmar"
            type="password"
            className="campo"
            autoComplete="new-password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            required
          />
        </div>
        {erro && (
          <p role="alert" className="border-l-4 border-brand bg-brand/5 px-4 py-3 text-sm text-brand">
            {erro}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-contorno" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="btn-brand" disabled={salvando}>
            {salvando && <Loader2 size={14} className="animate-spin" />} Salvar senha
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TrocarSenha;
