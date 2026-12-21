import { ArrowUpRight } from "lucide-react";

// Mesmo visual do botão "Candidatar-se" do site (só para a pré-visualização).
export const classeBotaoCandidatar =
  "inline-flex w-full items-center justify-center gap-2 px-7 py-4 border border-brand text-brand transition-colors duration-300 hover:bg-brand hover:text-brand-foreground";

const BotaoCandidatar = () => (
  <span className={classeBotaoCandidatar} aria-hidden="true">
    Candidatar-se <ArrowUpRight size={14} />
  </span>
);

export default BotaoCandidatar;
