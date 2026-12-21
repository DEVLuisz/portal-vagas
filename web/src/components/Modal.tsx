import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type Props = {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  largura?: "sm" | "md" | "xl";
};

const LARGURAS = { sm: "max-w-md", md: "max-w-2xl", xl: "max-w-7xl" };

const Modal = ({ titulo, aoFechar, children, rodape, largura = "sm" }: Props) => {
  const painelRef = useRef<HTMLDivElement>(null);
  const fecharRef = useRef(aoFechar);
  fecharRef.current = aoFechar;

  // Roda só ao abrir/fechar (não a cada render), para não roubar o foco.
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    painelRef.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fecharRef.current();
    document.addEventListener("keydown", tecla);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = overflow;
      anterior?.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-carbon/70 p-4 sm:p-8"
      onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}
    >
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className={`my-auto w-full ${LARGURAS[largura]} bg-surface shadow-2xl focus:outline-none`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-foreground/10 px-6 py-4">
          <h2 className="font-bold text-lg">{titulo}</h2>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="p-1 text-foreground/50 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X size={20} />
          </button>
        </div>
        <div className="px-6 py-6">{children}</div>
        {rodape && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-foreground/10 px-6 py-4">{rodape}</div>
        )}
      </div>
    </div>
  );
};

export default Modal;
