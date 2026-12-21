import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

type Aviso = { id: number; texto: string; tipo: "ok" | "erro" };
type Mostrar = (texto: string, tipo?: Aviso["tipo"]) => void;

const Contexto = createContext<Mostrar>(() => {});

export const useAviso = () => useContext(Contexto);

export const ProvedorAvisos = ({ children }: { children: ReactNode }) => {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const mostrar = useCallback<Mostrar>((texto, tipo = "ok") => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a, { id, texto, tipo }]);
    window.setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === "erro" ? 7000 : 4000);
  }, []);

  return (
    <Contexto.Provider value={mostrar}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[60] flex w-[min(24rem,calc(100vw-3rem))] flex-col gap-3">
        {avisos.map((a) => (
          <div
            key={a.id}
            role={a.tipo === "erro" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 border-l-4 bg-carbon px-5 py-4 text-carbon-foreground shadow-xl ${
              a.tipo === "erro" ? "border-brand" : "border-ok"
            }`}
          >
            {a.tipo === "erro" ? (
              <CircleAlert size={18} className="mt-0.5 shrink-0 text-brand" />
            ) : (
              <CircleCheck size={18} className="mt-0.5 shrink-0 text-ok" />
            )}
            <span className="text-sm leading-relaxed">{a.texto}</span>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
};
