import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { api } from "../api";
import type { Usuario } from "../tipos";

const Login = ({ aoEntrar }: { aoEntrar: (u: Usuario) => void }) => {
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      aoEntrar(await api.login(login, senha));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível entrar.");
      setSenha("");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-carbon p-6">
      <div className="w-full max-w-md bg-surface p-8 sm:p-12">
        <div className="flex items-center gap-4 mb-6">
          <div className="h-px w-12 bg-brand" />
          <span className="eyebrow text-brand">Grupo Ravanello</span>
        </div>
        <h1 className="titulo-tela mb-2">Portal de Vagas</h1>
        <p className="text-foreground/60 mb-10">Entre para cadastrar e acompanhar as vagas do site.</p>

        <form onSubmit={entrar} className="space-y-8">
          <div>
            <label htmlFor="login" className="rotulo">
              Usuário
            </label>
            <input
              id="login"
              className="campo"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              required
            />
          </div>
          <div>
            <label htmlFor="senha" className="rotulo">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              className="campo"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {erro && (
            <p role="alert" className="border-l-4 border-brand bg-brand/5 px-4 py-3 text-sm text-brand">
              {erro}
            </p>
          )}

          <button type="submit" disabled={enviando} className="btn-brand w-full py-4">
            {enviando ? <Loader2 size={16} className="animate-spin" /> : <>Entrar <ArrowRight size={14} /></>}
          </button>
        </form>
      </div>
    </main>
  );
};

export default Login;
