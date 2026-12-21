import { useEffect, useState } from "react";

const FUSO = "America/Sao_Paulo";

const formatoDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

// "09/12/2026 às 14:30"
export const dataHora = (iso: string | Date) => formatoDataHora.format(new Date(iso)).replace(", ", " às ");

export const data = (iso: string | Date) => formatoData.format(new Date(iso));

// Tempo que falta até `iso`: "12 d 4 h", "5 h 20 min", "14 min 08 s".
export const tempoRestante = (iso: string, agora: number) => {
  const ms = new Date(iso).getTime() - agora;
  if (ms <= 0) return "encerrando…";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min ${String(seg).padStart(2, "0")} s`;
};

export const msRestantes = (iso: string, agora: number) => new Date(iso).getTime() - agora;

// Relógio que re-renderiza o componente a cada `intervalo` ms (contagem regressiva).
export const useAgora = (intervalo = 1000) => {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), intervalo);
    return () => window.clearInterval(id);
  }, [intervalo]);
  return agora;
};

// Converte para o formato do <input type="datetime-local"> (horário do computador).
export const paraInputLocal = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

// Hoje + N dias, às 23:59.
export const daquiDias = (dias: number) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(23, 59, 0, 0);
  return d;
};
