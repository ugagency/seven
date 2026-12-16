"use client";
 
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { ABAS, Botao, COR_ABA, Estado, Rotulo, Secao, Titulo, campoCls, fmtData, fmtDataHora, fmtNum, fmtReais, th, theadCls, useApi, useEu, type J } from "../_lib";

const PERGUNTAS = ["O que encerra até sexta sem fornecedor?", "Quais marcas estão sem fornecedor?", "Como estão os indicadores?"];

function Bloco({ titulo, sub, link, restrito, children, className = "" }: { titulo: string; sub?: string; link?: string; restrito?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-[#EAECF0] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)] ${className}`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h3 className="text-[15px] font-semibold text-[#101828]">{titulo}</h3>
          {sub && <span className="text-[13px] text-[#667085]">{sub}</span>}
          {restrito && <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-medium text-[#344054]">restrito</span>}
        </div>
        {link && <Link href={link} className="text-[14px] font-semibold text-[#00756D] hover:underline">Ver itens</Link>}
      </div>
      {children}
    </section>
  );
}

const Grande = ({ v, cor }: { v: string; cor?: string }) => <div className="text-[30px] font-semibold leading-none tracking-tight tabular-nums" style={{ color: cor }}>{v}</div>;
const Indisponivel = ({ i }: { i: J }) => <p className="text-[14px] text-[#667085]">Indisponível. {i.motivo}</p>;

function Barra({ rotulo, sub, pct, cor = "#0B1A2A", valor, href }: { rotulo: string; sub?: string; pct: number; cor?: string; valor: string; href?: string }) {
  const nome = href ? <Link href={href} className="font-semibold hover:underline">{rotulo}</Link> : <span className="font-semibold">{rotulo}</span>;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[14px]">
        <span>{nome} {sub && <span className="text-[13px] text-[#667085]">{sub}</span>}</span>
        <span className="font-bold tabular-nums">{valor}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F2F4F7]"><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: cor }} /></div>
    </div>
  );
}

function Serie({ serie }: { serie: J[] }) {
  if (!serie.length) return <p className="text-[14px] text-[#667085]">Sem captura no período.</p>;
  const max = Math.max(...serie.map((s) => s.linhas));
  return (
    <div>
      <div className="flex h-44 items-end gap-1.5" role="img" aria-label={`Linhas capturadas por dia, de ${fmtData(serie[0].dia)} a ${fmtData(serie[serie.length - 1].dia)}; maior dia com ${fmtNum(max)} linhas`}>
        {serie.map((s, i) => {
          const ultimo = i === serie.length - 1;
          const baixo = s.linhas < max * 0.2;
          return (
            <div key={s.dia} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${fmtData(s.dia)}: ${fmtNum(s.linhas)} linhas`}>
              {serie.length <= 31 && <span className="mb-1 text-[11px] font-semibold tabular-nums text-[#344054]">{fmtNum(s.linhas)}</span>}
              <div className="w-full rounded-t-md" style={{ height: `max(4px, calc(${(100 * s.linhas) / max}% - 16px))`, background: ultimo ? "#00A99D" : baixo ? "#F5C77E" : "#1E3550" }} />
            </div>
          );
        })}
      </div>
      <div className="mono mt-2 flex justify-between text-[11px] text-[#667085]"><span>{fmtData(serie[0].dia)}</span><span>{fmtData(serie[serie.length - 1].dia)}</span></div>
    </div>
  );
}

/** Modo TV: tela cheia para a parede da equipe, nas cores da Seven. Desenhada em 1920x1080 e escalada para a tela.
 * Os slides passam sozinhos a cada 15 s (equipe no mês, hoje e um por cotador), os dados atualizam a cada minuto
 * e os alertas seguem as metas do Admin. */
const TV = { fundo: "#ECEEF3", azul: "#21224E", azulMedio: "#5B67B8", azulClaro: "#9AA2D6", azulPalido: "#DFE2F4", trilho: "#EEF0F6", amarelo: "#F5C842", vermelho: "#F97066", texto: "#15162E", suave: "#5D637A", fraco: "#8A90A6" };
const FONTE_TV = "'Plus Jakarta Sans', system-ui, sans-serif";
const CORES_PESSOA = ["#21224E", "#5B67B8", "#B8862B", "#2E7D6B", "#9B4D8C", "#C2553D"];
const iniciais = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const n0 = (v: any) => fmtNum(v ?? 0);
const pct = (v: any) => (v != null ? `${fmtNum(v, 1)}%` : "–");
const DIA_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const dataCurta = (iso: string) => { const d = new Date(iso + "T12:00:00"); return String(d.getDate()); };

function CartaoTV({ children, escuro, cor, style }: { children: React.ReactNode; escuro?: boolean; cor?: string; style?: React.CSSProperties }) {
  return <div style={{ background: cor || (escuro ? TV.azul : "#fff"), color: escuro ? "#fff" : TV.texto, borderRadius: 32, padding: 30, minWidth: 0, overflow: "hidden", ...style }}>{children}</div>;
}
const TituloCartao = ({ t, sub, claro }: { t: string; sub?: string; claro?: boolean }) => (
  <div><div style={{ fontSize: 22, fontWeight: 600 }}>{t}</div>{sub && <div style={{ fontSize: 15, color: claro ? "#AEB3CC" : TV.suave, marginTop: 4 }}>{sub}</div>}</div>
);
const NumeroGrande = ({ v, rotulo }: { v: string; rotulo: string }) => (
  <div><div style={{ fontSize: 76, letterSpacing: -2, lineHeight: 1 }}>{v}</div><div style={{ fontSize: 17, color: TV.suave, marginTop: 6 }}>{rotulo}</div></div>
);

function BarraProporcao({ partes }: { partes: { rotulo: string; valor: number; estilo: "cheio" | "listra" | "amarelo" | "contorno" }[] }) {
  const total = partes.reduce((a, p) => a + p.valor, 0) || 1;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end", marginTop: 22 }}>
      {partes.filter((p) => p.valor > 0).map((p) => {
        const w = Math.max(7, (100 * p.valor) / total);
        const base: React.CSSProperties = { borderRadius: 999, height: 48, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 17, fontWeight: 700, boxSizing: "border-box", whiteSpace: "nowrap" };
        const est: React.CSSProperties = p.estilo === "cheio" ? { background: TV.azul, color: "#fff" } : p.estilo === "amarelo" ? { background: TV.amarelo } : p.estilo === "contorno" ? { border: `2px solid ${TV.texto}` } : { background: "repeating-linear-gradient(135deg, #D5D9E6 0 2px, #F6F7FB 2px 10px)" };
        return (
          <div key={p.rotulo} style={{ width: `${w}%`, minWidth: 0 }}>
            <div style={{ fontSize: 15, color: TV.suave, marginBottom: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.rotulo}</div>
            <div style={{ ...base, ...est }}>{Math.round((100 * p.valor) / total)}%</div>
          </div>
        );
      })}
    </div>
  );
}

function Medidor({ valor, meta }: { valor: number | null; meta?: number | null }) {
  const L = Math.PI * 120;
  const v = Math.max(0, Math.min(100, valor || 0));
  const ang = Math.PI - (Math.PI * (meta || 0)) / 100;
  const p = (r: number) => [150 + r * Math.cos(ang), 150 - r * Math.sin(ang)];
  return (
    <div style={{ position: "relative", width: 300, height: 170, margin: "auto auto 0" }}>
      <svg width="300" height="170" viewBox="0 0 300 170" role="img" aria-label={`${pct(valor)} apresentado`}>
        <path d="M 30 150 A 120 120 0 0 1 270 150" fill="none" stroke={TV.trilho} strokeWidth="30" strokeLinecap="round" />
        {v > 0 && <path d="M 30 150 A 120 120 0 0 1 270 150" fill="none" stroke={TV.azul} strokeWidth="30" strokeLinecap="round" strokeDasharray={`${(L * v) / 100} ${L}`} />}
        {meta != null && <line x1={p(100)[0]} y1={p(100)[1]} x2={p(142)[0]} y2={p(142)[1]} stroke={TV.amarelo} strokeWidth="5" strokeLinecap="round" />}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 4, textAlign: "center" }}>
        <div style={{ fontSize: 52, fontWeight: 700, letterSpacing: -1, lineHeight: 1 }}>{pct(valor)}</div>
        {meta != null && <div style={{ fontSize: 15, color: TV.suave, marginTop: 4 }}>meta {fmtNum(meta)}%</div>}
      </div>
    </div>
  );
}

function Anel({ feito, meta, rotulo, tam = 200, cor = TV.amarelo }: { feito: number; meta: number | null; rotulo: string; tam?: number; cor?: string }) {
  const r = tam / 2 - 18, c = 2 * Math.PI * r;
  const f = meta ? Math.min(1, feito / meta) : 0;
  return (
    <div style={{ position: "relative", width: tam, height: tam }}>
      <svg width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`} role="img" aria-label={`${feito} de ${meta ?? "sem meta"} ${rotulo}`}>
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={TV.trilho} strokeWidth="22" />
        {f > 0 && <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={cor} strokeWidth="22" strokeLinecap="round" strokeDasharray={`${c * f} ${c}`} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} />}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: tam / 4.2, fontWeight: 700, lineHeight: 1 }}>{n0(feito)}{meta != null && <span style={{ color: TV.fraco, fontWeight: 500 }}>/{fmtNum(meta)}</span>}</div>
        <div style={{ fontSize: 15, color: TV.suave, marginTop: 6 }}>{rotulo}</div>
      </div>
    </div>
  );
}

function BarrasStatus({ itens }: { itens: J[] }) {
  const max = Math.max(1, ...itens.map((x) => x.linhas ?? x.n));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
      {itens.slice(0, 8).map((x) => {
        const nome = x.status ?? x.motivo, v = x.linhas ?? x.n;
        const cor = nome === "Preço apresentado ao cliente" ? TV.azul : nome === "Ainda não cotado" ? TV.azulPalido : nome === "Fornecedor não respondeu a tempo" ? TV.amarelo : nome === "Fornecedor não respondeu" ? TV.azulClaro : TV.texto;
        return (
          <div key={nome} style={{ display: "grid", gridTemplateColumns: "340px 1fr 70px", gap: 16, alignItems: "center", fontSize: 15 }}>
            <span style={{ textAlign: "right", color: "#2E3146", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nome}</span>
            <div style={{ height: 16, borderRadius: 999, background: TV.trilho }}><div style={{ height: 16, borderRadius: 999, width: `${Math.max(1, (100 * v) / max)}%`, background: cor }} /></div>
            <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{n0(v)}</span>
          </div>
        );
      })}
      {!itens.length && <div style={{ fontSize: 17, color: TV.suave }}>Nada no período.</div>}
    </div>
  );
}

function ColunasDias({ serie, media, hojeIso }: { serie: J[]; media: number | null; hojeIso: string }) {
  const max = Math.max(1, media || 0, ...serie.map((x) => x.n)) * 1.1;
  const alt = 170;
  return (
    <div style={{ position: "relative", flex: 1, marginTop: 18, display: "flex", alignItems: "flex-end", gap: 10, paddingBottom: 28 }}>
      {media != null && media > 0 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 28 + (alt * media) / max, borderTop: `2px dashed ${TV.azulClaro}` }} />}
      {serie.map((x) => {
        const hoje = x.dia === hojeIso;
        return (
          <div key={x.dia} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
            {hoje && <div style={{ position: "absolute", top: -36 - (alt * x.n) / max + alt, background: TV.texto, color: "#fff", borderRadius: 999, padding: "4px 12px", fontSize: 15, fontWeight: 700 }}>{x.n}</div>}
            <div style={{ width: "100%", maxWidth: 46, borderRadius: 999, height: Math.max(8, (alt * x.n) / max), background: hoje ? TV.azul : media != null && x.n >= media ? TV.azulClaro : "#D3D7EE" }} />
            <div style={{ position: "absolute", bottom: -28, fontSize: 13, color: TV.fraco }}>{dataCurta(x.dia)}</div>
          </div>
        );
      })}
      {!serie.length && <div style={{ fontSize: 17, color: TV.suave }}>Nenhum dia útil no mês ainda.</div>}
    </div>
  );
}

function GraficoHoras({ horas, horaAgora }: { horas: J[]; horaAgora: number }) {
  const W = 840, H = 190, base = 165;
  const x = (i: number) => 30 + (i * (W - 60)) / (horas.length - 1 || 1);
  const ate = horas.filter((h) => h.h <= horaAgora);
  const maxC = Math.max(5, ...horas.map((h) => h.capturados));
  let acc = 0;
  const acum = ate.map((h) => (acc += h.apresentadas));
  const maxA = Math.max(5, acc);
  const topo = ate.length ? "M " + ate.map((h, i) => `${x(i)} ${base - (h.capturados / maxC) * 150}`).join(" L ") : "";
  const area = ate.length ? `${topo} L ${x(ate.length - 1)} ${base} L ${x(0)} ${base} Z` : "";
  const linha = acum.length ? "M " + acum.map((v, i) => `${x(i)} ${base - (v / maxA) * 150}`).join(" L ") : "";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Capturados por hora e apresentadas acumuladas hoje" style={{ marginTop: 12, maxWidth: "100%" }}>
      {area && <path d={area} fill={TV.azulPalido} />}
      {topo && <path d={topo} fill="none" stroke={TV.azulMedio} strokeWidth="3" />}
      {linha && <path d={linha} fill="none" stroke={TV.texto} strokeWidth="3" strokeLinecap="round" />}
      {acum.length > 0 && <circle cx={x(acum.length - 1)} cy={base - (acc / maxA) * 150} r="7" fill={TV.texto} />}
      {acum.length > 0 && <text x={x(acum.length - 1) + 12} y={base - (acc / maxA) * 150 - 10} fontSize="16" fontWeight="700" fill={TV.texto}>{acc}</text>}
      {horas.map((h, i) => <text key={h.h} x={x(i)} y={186} fontSize="14" fill={TV.fraco} textAnchor="middle">{h.h}h</text>)}
    </svg>
  );
}

function ModoTV({ conta, onSair }: { conta: string; onSair: () => void }) {
  const { dados: d, erro, recarregar } = useApi<J>("/os/painel/tv", { conta });
  const [slide, setSlide] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [agora, setAgora] = useState(new Date());
  const [tela, setTela] = useState({ escala: 1, x: 0, y: 0 });
  const pessoas: J[] = d?.pessoas || [];
  const total = 2 + pessoas.length;
  useEffect(() => { const t = setInterval(recarregar, 60000); return () => clearInterval(t); }, [recarregar]);
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 15000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const ajusta = () => {
      const e = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      setTela({ escala: e, x: (window.innerWidth - 1920 * e) / 2, y: (window.innerHeight - 1080 * e) / 2 });
    };
    ajusta(); window.addEventListener("resize", ajusta);
    return () => window.removeEventListener("resize", ajusta);
  }, []);
  useEffect(() => {
    if (pausado) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % total), 15000);
    return () => clearInterval(t);
  }, [pausado, total]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSair();
      else if (e.key === "ArrowRight") setSlide((s) => (s + 1) % total);
      else if (e.key === "ArrowLeft") setSlide((s) => (s - 1 + total) % total);
      else if (e.key === " ") { e.preventDefault(); setPausado((p) => !p); }
    };
    window.addEventListener("keydown", k);
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => { window.removeEventListener("keydown", k); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); };
  }, [onSair, total]);
  const s = slide % Math.max(total, 1);
  const m: J = d?.mes || {}, h: J = d?.hoje || {}, metas: J = d?.metas || {};
  const hojeIso = (d?.agora || "").slice(0, 10);
  const horaAgora = d?.agora ? Number(d.agora.slice(11, 13)) : 0;
  const hora = (v?: string) => (v ? new Date(v).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "–");
  const proximo = s + 1 < total ? (s + 1 === 1 ? "Hoje" : pessoas[s - 1]?.nome) : "Equipe no mês";
  const corPessoa = (i: number) => CORES_PESSOA[i % CORES_PESSOA.length];
  const statusLinhas = (m.status || []) as J[];
  const soma = (f: (x: J) => boolean) => statusLinhas.filter(f).reduce((a, x) => a + x.linhas, 0);
  const APR = "Preço apresentado ao cliente", NAO = "Ainda não cotado", FNR = "Fornecedor não respondeu", FNT = "Fornecedor não respondeu a tempo";
  const metaPessoa = metas.apresentadas_dia_pessoa_min ?? null;
  const metaEquipe = metas.apresentadas_hoje_min ?? null;
  const nomeMesAtual = m.mes ? NOME_MES[Number(m.mes.slice(5)) - 1] : "";
  const dataHoje = d?.agora ? new Date(d.agora).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) : "";
  const abas = [{ i: 0, t: "Equipe no mês" }, { i: 1, t: "Hoje" }, { i: 2, t: "Cotadores" }];
  const abaAtiva = s >= 2 ? 2 : s;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: TV.fundo, overflow: "hidden" }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" />
      <div style={{ width: 1920, height: 1080, transform: `scale(${tela.escala})`, transformOrigin: "top left", position: "absolute", left: tela.x, top: tela.y, boxSizing: "border-box", padding: "40px 48px", fontFamily: FONTE_TV, color: TV.texto, display: "flex", flexDirection: "column", gap: 22 }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 72 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ background: "#fff", borderRadius: 999, height: 64, padding: "0 28px", display: "flex", alignItems: "center" }}><img src="/os/logo-seven.png" alt="Seven Suprimentos Industriais" style={{ height: 40, display: "block" }} /></div>
            <div style={{ background: "#fff", borderRadius: 999, height: 64, padding: "0 24px", display: "flex", alignItems: "center", fontSize: 20, fontWeight: 600 }}>Seven OS · Vale</div>
          </div>
          <nav style={{ background: "#fff", borderRadius: 999, padding: 8, display: "flex", gap: 6, fontSize: 20, fontWeight: 600 }}>
            {abas.map((a) => <button key={a.i} onClick={() => setSlide(a.i)} style={{ border: 0, cursor: "pointer", font: "inherit", borderRadius: 999, padding: "14px 28px", background: abaAtiva === a.i ? TV.texto : "transparent", color: abaAtiva === a.i ? "#fff" : TV.suave }}>{a.t}</button>)}
          </nav>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ background: "#fff", borderRadius: 999, height: 64, padding: "0 24px", display: "flex", alignItems: "center", gap: 12, fontSize: 18, color: TV.suave }}>
              <span style={{ display: "flex", gap: 6 }}>{Array.from({ length: total }, (_, i) => <span key={i} style={{ width: i === s ? 34 : 10, height: 10, borderRadius: 999, background: i === s ? TV.azul : "#C9CDDB" }} />)}</span>
              {pausado ? "pausado" : `próximo: ${proximo || ""}`}
            </div>
            <button onClick={onSair} title="Sair (Esc)" style={{ border: 0, cursor: "pointer", background: TV.texto, color: "#fff", borderRadius: 999, height: 64, padding: "0 28px", fontSize: 30, fontWeight: 700, fontFamily: FONTE_TV, fontVariantNumeric: "tabular-nums" }}>{agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</button>
          </div>
        </header>

        {erro && <div style={{ background: "#B42318", color: "#fff", borderRadius: 20, padding: "14px 22px", fontSize: 20 }}>{erro}</div>}
        {!!d?.alertas?.length && s !== 0 && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {d.alertas.slice(0, 4).map((a: J, i: number) => <div key={i} style={{ background: a.grave ? TV.vermelho : TV.amarelo, color: a.grave ? "#fff" : TV.texto, borderRadius: 999, padding: "10px 22px", fontSize: 18, fontWeight: 700 }}>{a.texto}</div>)}
          </div>
        )}
        {!d && !erro && <div style={{ fontSize: 24, color: TV.suave }}>Carregando...</div>}

        {d && s === 0 && (
          <>
            <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 40 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: 60, fontWeight: 500, letterSpacing: -1.5 }}>Desempenho Vale, <span style={{ color: TV.fraco }}>{nomeMesAtual}</span></h1>
                <BarraProporcao partes={[
                  { rotulo: "Apresentado", valor: soma((x) => x.status === APR), estilo: "cheio" },
                  { rotulo: "Fornecedor não respondeu", valor: soma((x) => x.status === FNR), estilo: "listra" },
                  { rotulo: "Não respondeu a tempo", valor: soma((x) => x.status === FNT), estilo: "amarelo" },
                  { rotulo: "Outros declínios", valor: soma((x) => ![APR, NAO, FNR, FNT].includes(x.status)), estilo: "contorno" },
                  { rotulo: "Ainda não cotado", valor: soma((x) => x.status === NAO), estilo: "listra" },
                ]} />
              </div>
              <div style={{ display: "flex", gap: 44 }}>
                <NumeroGrande v={n0(m.linhas)} rotulo="linhas a trabalhar" />
                <NumeroGrande v={n0(m.apresentadas)} rotulo="apresentadas ao cliente" />
                <NumeroGrande v={m.media_dia != null ? fmtNum(m.media_dia, 2) : "–"} rotulo={`por dia útil (${m.dias_uteis || 0} dias)`} />
              </div>
            </section>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 22, height: 350 }}>
              <CartaoTV style={{ display: "flex", flexDirection: "column" }}><TituloCartao t="Apresentado ao cliente" sub="linhas apresentadas sobre linhas a trabalhar" /><Medidor valor={m.pct_apresentado} meta={metas.pct_apresentado_min} /></CartaoTV>
              <CartaoTV style={{ gridColumn: "span 2", display: "flex", flexDirection: "column" }}>
                <TituloCartao t="Apresentadas por dia útil" sub={m.media_dia != null ? `pelo dia do envio ao Coupa · linha tracejada: média de ${fmtNum(m.media_dia, 2)}` : "pelo dia do envio ao Coupa"} />
                <ColunasDias serie={m.serie_dias || []} media={m.media_dia} hojeIso={hojeIso} />
              </CartaoTV>
              <div style={{ display: "flex", flexDirection: "column", gap: 22, minWidth: 0 }}>
                {m.total_orcado != null ? (
                  <CartaoTV escuro style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 600 }}><span>Total orçado</span><span style={{ opacity: 0.75 }}>{nomeMesAtual}</span></div>
                    <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: -1 }}>{fmtReais(m.total_orcado)}</div>
                    <div style={{ fontSize: 15, opacity: 0.75 }}>venda das linhas apresentadas</div>
                  </CartaoTV>
                ) : (
                  <CartaoTV escuro style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}><div style={{ fontSize: 18, fontWeight: 600 }}>Dias úteis no mês</div><div style={{ fontSize: 64 }}>{m.dias_uteis || 0}</div></CartaoTV>
                )}
                <CartaoTV style={{ padding: "24px 30px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div><div style={{ fontSize: 16, color: TV.suave }}>Ganhas com pedido</div><div style={{ fontSize: 40, fontWeight: 600 }}>{n0(m.ganhas)}</div></div>
                  <div style={{ background: TV.azulPalido, color: TV.azul, borderRadius: 999, padding: "8px 16px", fontSize: 16, fontWeight: 700 }}>{m.apresentadas ? `${fmtNum((100 * (m.ganhas || 0)) / m.apresentadas, 1)}% das apresentadas` : "–"}</div>
                </CartaoTV>
              </div>
            </section>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 22, flex: 1, minHeight: 0 }}>
              <CartaoTV style={{ gridColumn: "span 2" }}><div style={{ marginBottom: 18 }}><TituloCartao t="Linhas por status no mês" /></div><BarrasStatus itens={statusLinhas} /></CartaoTV>
              <CartaoTV>
                <div style={{ marginBottom: 10 }}><TituloCartao t="Cotadores no mês" /></div>
                {pessoas.slice(0, 4).map((p, i) => (
                  <div key={p.user_id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: `1px solid ${TV.trilho}` }}>
                    <div style={{ width: 50, height: 50, borderRadius: "50%", background: corPessoa(i), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 18 }}>{iniciais(p.nome)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 19, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.nome}</div><div style={{ fontSize: 15, color: TV.suave }}>{n0(p.apresentadas)} apresentadas · {p.media_dia != null ? fmtNum(p.media_dia, 1) : "–"}/dia</div></div>
                    <div style={{ fontSize: 26, fontWeight: 700 }}>{pct(p.pct_apresentado)}</div>
                  </div>
                ))}
                {!pessoas.length && <div style={{ fontSize: 17, color: TV.suave }}>Distribua os itens na fila para ver cada cotador.</div>}
              </CartaoTV>
              <CartaoTV escuro>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><TituloCartao t="Alertas" claro /><div style={{ fontSize: 40 }}>{d.alertas?.length || 0}</div></div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                  {(d.alertas || []).slice(0, 4).map((a: J, i: number) => (
                    <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", background: "rgba(255,255,255,.08)", borderRadius: 20, padding: "12px 16px" }}>
                      <span style={{ width: 14, height: 14, borderRadius: "50%", background: a.grave ? TV.vermelho : TV.amarelo, flex: "none" }} />
                      <div style={{ fontSize: 17, fontWeight: 600 }}>{a.texto}</div>
                    </div>
                  ))}
                  {!d.alertas?.length && <div style={{ fontSize: 17, color: "#AEB3CC" }}>Tudo dentro das metas.</div>}
                </div>
              </CartaoTV>
            </section>
          </>
        )}

        {d && s === 1 && (
          <>
            <section style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 80 }}>
              <h1 style={{ margin: 0, fontSize: 60, fontWeight: 500, letterSpacing: -1.5 }}>Hoje, <span style={{ color: TV.fraco }}>{dataHoje}</span></h1>
            </section>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 22, height: 190 }}>
              {[
                { t: "Capturados hoje", v: h.capturados, tag: `última ${hora(h.ultima_captura)}`, tagSt: { color: TV.suave, fontWeight: 500 } },
                { t: "Apresentadas hoje", v: h.apresentadas, cor: TV.amarelo, tag: metaEquipe != null ? `meta ${fmtNum(metaEquipe)}` : undefined, tagSt: { background: TV.texto, color: "#fff", borderRadius: 999, padding: "4px 12px" } },
                { t: "Encerram hoje", v: h.encerra_hoje, numCor: h.encerra_hoje ? "#B42318" : undefined, tag: "a cotar", tagSt: { background: "#FEE4E2", color: "#B42318", borderRadius: 999, padding: "4px 12px" } },
                { t: "Sem responsável", v: h.sem_responsavel, tag: "distribuir", tagSt: { background: "#FEF0C7", color: "#93370D", borderRadius: 999, padding: "4px 12px" } },
              ].map((c) => (
                <CartaoTV key={c.t} cor={c.cor} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "28px 30px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 20, fontWeight: 600 }}><span>{c.t}</span>{c.tag && <span style={{ fontSize: 15, ...c.tagSt }}>{c.tag}</span>}</div>
                  <div style={{ fontSize: 72, letterSpacing: -2, lineHeight: 1, color: c.numCor }}>{n0(c.v)}</div>
                </CartaoTV>
              ))}
            </section>
            <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 22, height: 300 }}>
              <CartaoTV style={{ gridColumn: "span 2", padding: "28px 30px 20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <TituloCartao t="Ao longo do dia" />
                  <div style={{ display: "flex", gap: 22, fontSize: 15, color: TV.suave }}><span style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ width: 14, height: 14, borderRadius: 4, background: TV.azulPalido, border: `2px solid ${TV.azulMedio}` }} />capturados por hora</span><span style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ width: 14, height: 4, borderRadius: 2, background: TV.texto }} />apresentadas no dia</span></div>
                </div>
                <GraficoHoras horas={h.por_hora || []} horaAgora={horaAgora} />
              </CartaoTV>
              <CartaoTV style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ alignSelf: "stretch" }}><TituloCartao t="Meta do dia" sub={metaEquipe == null ? "defina em Admin, metas do modo TV" : undefined} /></div>
                <div style={{ marginTop: 10 }}><Anel feito={h.apresentadas || 0} meta={metaEquipe} rotulo="apresentadas" tam={190} /></div>
              </CartaoTV>
              <CartaoTV escuro>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><TituloCartao t="Marcas de hoje" claro /><div style={{ fontSize: 15, color: "#AEB3CC" }}>uma pessoa por marca</div></div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
                  {pessoas.flatMap((p, i) => (p.marcas_hoje || []).map((mm: J) => ({ ...mm, nome: p.nome, i }))).sort((a: J, b: J) => b.n - a.n).slice(0, 4).map((mm: J) => (
                    <div key={mm.marca} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(255,255,255,.08)", borderRadius: 18, padding: "8px 14px" }}>
                      <span style={{ fontSize: 18, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{mm.marca} <span style={{ color: "#AEB3CC", fontWeight: 500 }}>· {mm.n}</span></span>
                      <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, color: "#D2D5E6" }}>{mm.nome}<span style={{ width: 30, height: 30, borderRadius: "50%", background: corPessoa(mm.i), border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff" }}>{iniciais(mm.nome)}</span></span>
                    </div>
                  ))}
                  {!pessoas.some((p) => p.marcas_hoje?.length) && <div style={{ fontSize: 17, color: "#AEB3CC" }}>A divisão por marca de hoje ainda não foi feita.</div>}
                </div>
              </CartaoTV>
            </section>
            <CartaoTV style={{ flex: 1, minHeight: 0, padding: "24px 30px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 19 }}>
                <thead><tr style={{ color: TV.suave, fontSize: 15, textAlign: "left" }}>
                  {["Cotador", "Apresentadas hoje", "Declinadas hoje", "Em aberto", "Encerram hoje", "Apresentado no mês"].map((t, i) => <th key={t} style={{ padding: "0 0 10px", fontWeight: 500, textAlign: i ? "right" : "left" }}>{t}</th>)}
                </tr></thead>
                <tbody>
                  {pessoas.slice(0, 4).map((p, i) => (
                    <tr key={p.user_id} style={{ background: i % 2 ? "#fff" : "#F6F7FB" }}>
                      <td style={{ padding: "10px 12px", borderRadius: "16px 0 0 16px" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 12, fontWeight: 600 }}><span style={{ width: 40, height: 40, borderRadius: "50%", background: corPessoa(i), color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>{iniciais(p.nome)}</span>{p.nome}</span></td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>{n0(p.apresentadas_hoje)}</td>
                      <td style={{ textAlign: "right" }}>{n0(p.declinadas_hoje)}</td>
                      <td style={{ textAlign: "right" }}>{n0(p.abertos)}</td>
                      <td style={{ textAlign: "right", fontWeight: 700, color: p.encerra_hoje ? "#B42318" : undefined }}>{n0(p.encerra_hoje)}</td>
                      <td style={{ textAlign: "right", paddingRight: 12, borderRadius: "0 16px 16px 0" }}>{pct(p.pct_apresentado)}</td>
                    </tr>
                  ))}
                  {!pessoas.length && <tr><td colSpan={6} style={{ padding: 14, color: TV.suave }}>Nenhum item atribuído ainda: distribua na fila para ver cada cotador.</td></tr>}
                </tbody>
              </table>
            </CartaoTV>
          </>
        )}

        {d && s >= 2 && pessoas[s - 2] && (() => {
          const i = s - 2, p = pessoas[i];
          const semMax = Math.max(1, ...p.semana.map((x: J) => x.n));
          const declPct = p.linhas ? (100 * p.declinadas) / p.linhas : 0;
          return (
            <>
              <section style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 40 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h1 style={{ margin: 0, fontSize: 60, fontWeight: 500, letterSpacing: -1.5 }}>{p.nome}, <span style={{ color: TV.fraco }}>{p.ranking}º no mês</span></h1>
                  <BarraProporcao partes={[
                    { rotulo: "Apresentado no mês", valor: p.apresentadas, estilo: "cheio" },
                    { rotulo: "Declinado", valor: p.declinadas, estilo: "amarelo" },
                    { rotulo: "Ainda não cotado", valor: Math.max(0, p.linhas - p.apresentadas - p.declinadas), estilo: "listra" },
                  ]} />
                </div>
                <div style={{ display: "flex", gap: 44 }}>
                  <NumeroGrande v={n0(p.linhas)} rotulo="linhas no mês" />
                  <NumeroGrande v={n0(p.apresentadas)} rotulo="apresentadas" />
                  <NumeroGrande v={n0(p.abertos)} rotulo="em aberto agora" />
                </div>
              </section>
              <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gridTemplateRows: "380px minmax(0, 1fr)", gap: 22, flex: 1, minHeight: 0 }}>
                <CartaoTV cor={corPessoa(i)} escuro style={{ background: corPessoa(i), display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ background: "rgba(255,255,255,.18)", borderRadius: 999, padding: "8px 16px", fontSize: 16, fontWeight: 600 }}>{p.ranking}º no mês</span><span style={{ fontSize: 16, opacity: 0.85 }}>{p.media_dia != null ? `${fmtNum(p.media_dia, 1)} por dia útil` : ""}</span></div>
                  <div style={{ width: 150, height: 150, borderRadius: "50%", background: "#fff", color: corPessoa(i), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, fontWeight: 800, alignSelf: "center" }}>{iniciais(p.nome)}</div>
                  <div><div style={{ fontSize: 28, fontWeight: 700 }}>{p.nome}</div><div style={{ fontSize: 16, opacity: 0.85 }}>{p.marcas_hoje?.length ? `${p.marcas_hoje.slice(0, 2).map((x: J) => x.marca).join(", ")}${p.marcas_hoje.length > 2 ? ` e mais ${p.marcas_hoje.length - 2}` : ""} hoje` : `${fmtNum(declPct, 0)}% declinado no mês`}</div></div>
                </CartaoTV>
                <CartaoTV style={{ display: "flex", flexDirection: "column" }}>
                  <TituloCartao t="Apresentadas na semana" />
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 8 }}><span style={{ fontSize: 48, fontWeight: 500, letterSpacing: -1 }}>{n0(p.semana.reduce((a: number, x: J) => a + x.n, 0))}</span><span style={{ fontSize: 15, color: TV.suave }}>de segunda a hoje</span></div>
                  <div style={{ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 6px 26px" }}>
                    {p.semana.map((x: J) => {
                      const hoje = x.dia === hojeIso;
                      const cor = hoje ? TV.amarelo : x.futuro ? "#C9CDDB" : TV.texto;
                      return (
                        <div key={x.dia} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, position: "relative", width: 60 }}>
                          {hoje && <div style={{ background: TV.amarelo, borderRadius: 999, padding: "4px 10px", fontSize: 14, fontWeight: 700, whiteSpace: "nowrap" }}>{x.n} hoje</div>}
                          <div style={{ width: 14, height: Math.max(6, (120 * x.n) / semMax), borderRadius: 999, background: cor }} />
                          <div style={{ width: 10, height: 10, borderRadius: "50%", background: cor }} />
                          <div style={{ position: "absolute", bottom: -26, fontSize: 14, color: TV.fraco }}>{DIA_SEMANA[new Date(x.dia + "T12:00:00").getDay()]}</div>
                        </div>
                      );
                    })}
                  </div>
                </CartaoTV>
                <CartaoTV style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ alignSelf: "stretch", display: "flex", justifyContent: "space-between", alignItems: "center" }}><TituloCartao t="Meta do dia" sub={metaPessoa == null ? "defina em Admin" : undefined} />{metaPessoa != null && p.apresentadas_hoje >= metaPessoa && <span style={{ background: TV.azulPalido, color: TV.azul, borderRadius: 999, padding: "6px 14px", fontSize: 15, fontWeight: 700 }}>batida</span>}</div>
                  <div style={{ marginTop: 20 }}><Anel feito={p.apresentadas_hoje} meta={metaPessoa} rotulo="apresentadas hoje" tam={230} cor={TV.azul} /></div>
                </CartaoTV>
                <CartaoTV escuro style={{ gridRow: "span 2", display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><TituloCartao t="Próximos prazos" claro /><div style={{ fontSize: 44 }}>{n0(p.encerra_hoje)}<span style={{ color: "#8B90B0" }}>/{n0(p.abertos)}</span></div></div>
                  <div style={{ fontSize: 15, color: "#AEB3CC", marginTop: 2 }}>encerram hoje / em aberto</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 18 }}>
                    {(p.encerram || []).map((e: J, k: number) => {
                      const hoje = e.prazo === hojeIso;
                      return (
                        <div key={k} style={{ display: "flex", gap: 14, alignItems: "center", background: "rgba(255,255,255,.08)", borderRadius: 18, padding: "12px 14px" }}>
                          <span style={{ width: 44, height: 44, borderRadius: "50%", background: hoje ? TV.vermelho : TV.amarelo, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: TV.texto }}>{hoje ? "hoje" : fmtData(e.prazo).slice(0, 5)}</span>
                          <div style={{ minWidth: 0, flex: 1 }}><div style={{ fontSize: 17, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.produto}</div><div style={{ fontSize: 14, color: "#AEB3CC", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{[e.fabricante, `evento ${e.evento}`].filter(Boolean).join(" · ")}</div></div>
                        </div>
                      );
                    })}
                    {!p.encerram?.length && <div style={{ fontSize: 17, color: "#AEB3CC" }}>Nada em aberto.</div>}
                  </div>
                </CartaoTV>
                <CartaoTV style={{ gridColumn: "span 2", padding: "28px 30px" }}><div style={{ marginBottom: 16 }}><TituloCartao t="Por que declinou no mês" /></div><BarrasStatus itens={p.motivos || []} /></CartaoTV>
                <CartaoTV style={{ padding: "28px 30px" }}>
                  <div style={{ marginBottom: 14 }}><TituloCartao t="Marcas de hoje" /></div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {(p.marcas_hoje || []).map((mm: J, k: number) => <span key={mm.marca} style={{ background: k === 0 ? TV.azul : TV.azulPalido, color: k === 0 ? "#fff" : TV.azul, borderRadius: 999, padding: "10px 18px", fontSize: 17, fontWeight: 600 }}>{mm.marca} · {mm.n}</span>)}
                    {!p.marcas_hoje?.length && <div style={{ fontSize: 17, color: TV.suave }}>Sem divisão por marca hoje.</div>}
                  </div>
                </CartaoTV>
              </section>
            </>
          );
        })()}
      </div>
    </div>
  );
}

const NOME_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeMes = (m: string) => `${NOME_MES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;

/** O mesmo quadro do Power BI "Desempenho VALE" da Seven, calculado no OS. */
function Desempenho({ conta }: { conta: string }) {
  const [mes, setMes] = useState("");
  const [pessoas, setPessoas] = useState<string[]>([]);
  const eq = useApi<J>("/os/equipe");
  const { dados: d, erro, carregando } = useApi<J>("/os/painel/desempenho", { mes, pessoa: pessoas, conta });
  const equipe: J[] = eq.dados?.equipe || [];
  const hist: string[] = d?.pessoas_historico || [];
  const chip = (ativo: boolean) => `rounded-lg border px-3 py-1.5 text-[13px] font-medium ${ativo ? "border-[#00756D] bg-[#00A99D] text-white" : "border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F8F9FB]"}`;
  const st: J[] = d?.status || [];
  const maior = Math.max(1, ...st.map((x) => x.linhas));
  return (
    <>
      <Secao titulo="Desempenho" sub="o mesmo quadro do Power BI, pelo prazo do evento no mês" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className={chip(!pessoas.length)} onClick={() => setPessoas([])}>Todos</button>
        {(hist.length ? hist.map((n) => ({ user_id: `hist:${n}`, nome: n.charAt(0) + n.slice(1).toLowerCase() })) : equipe).map((p) => <button key={p.user_id} className={chip(pessoas.includes(p.user_id))} aria-pressed={pessoas.includes(p.user_id)} onClick={() => setPessoas(pessoas.includes(p.user_id) ? pessoas.filter((x) => x !== p.user_id) : [...pessoas, p.user_id])}>{p.nome}</button>)}
        <span className="mx-2 h-6 w-px bg-[#EAECF0]" />
        {(d?.meses || []).slice(0, 6).map((m: string) => <button key={m} className={chip((mes || d?.mes) === m)} onClick={() => { setMes(m); setPessoas([]); }}>{nomeMes(m)}</button>)}
        {d?.fonte && <span className="ml-1 text-[12px] text-[#667085]">números do {d.fonte}, antes do uso do Seven OS</span>}
      </div>
      {erro && <Estado erro={erro} carregando={false} />}
      {d && (
        <div className={`grid gap-5 lg:grid-cols-4 ${carregando ? "opacity-60" : ""}`}>
          <Bloco titulo="Linhas a trabalhar" sub={nomeMes(d.mes)}><div className="text-[40px] font-semibold tabular-nums">{fmtNum(d.linhas)}</div></Bloco>
          <Bloco titulo="Linhas apresentadas ao cliente" sub={d.media_dia != null ? `${fmtNum(d.media_dia, 2)} por dia útil (${d.dias_uteis} dias)` : "mês ainda não começou"}><div className="text-[40px] font-semibold tabular-nums">{fmtNum(d.apresentadas)}</div></Bloco>
          <Bloco titulo="Apresentado ao cliente" sub="linhas apresentadas sobre linhas a trabalhar">
            <div className="text-[40px] font-semibold tabular-nums">{d.pct_apresentado != null ? `${fmtNum(d.pct_apresentado, 2)}%` : "–"}</div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#EAECF0]"><div className="h-full bg-[#00A99D]" style={{ width: `${Math.min(100, d.pct_apresentado || 0)}%` }} /></div>
          </Bloco>
          <Bloco titulo="Total orçado" sub="venda x quantidade das apresentadas" restrito>{d.total_orcado != null ? <div style={{ containerType: "inline-size" }}><div className="whitespace-nowrap font-semibold tabular-nums" style={{ fontSize: "min(32px, 10cqw)" }}>{fmtReais(d.total_orcado)}</div></div> : <p className="text-[14px] text-[#667085]">Sem permissão para ver valores de venda.</p>}</Bloco>
          <Bloco titulo="Linhas por status" sub={d.base} className="lg:col-span-4">
            {st.length ? <div className="space-y-3">{st.map((x) => <Barra key={x.status} rotulo={x.status} pct={(100 * x.linhas) / maior} cor={x.status === "Preço apresentado ao cliente" ? "#00A99D" : x.status === "Ainda não cotado" ? "#98A2B3" : "#0B1A2A"} valor={fmtNum(x.linhas)} />)}</div> : <p className="text-[14px] text-[#667085]">Nenhum item com prazo neste mês.</p>}
          </Bloco>
        </div>
      )}
    </>
  );
}

function Painel() {
  const eu = useEu();
  const router = useRouter();
  const [dias, setDias] = useState(15);
  const [conta, setConta] = useState("");
  const [pergunta, setPergunta] = useState("");
  const sp = useSearchParams();
  const [tv, setTv] = useState(sp.get("tv") === "1");
  const { dados, erro, carregando } = useApi<J>("/os/painel", { dias, conta });
  const ind: Record<string, J> = Object.fromEntries((dados?.indicadores || []).map((i: J) => [i.chave, i]));
  const perguntar = (p: string) => p.trim() && router.push(`/os/assistente?pergunta=${encodeURIComponent(p.trim())}`);

  return (
    <>
      <Titulo sub={`Saúde da captura e oportunidades comerciais. Últimos ${dias} dias.`}
        acoes={<>
          <select aria-label="Período" className={campoCls} style={{ width: 170 }} value={dias} onChange={(e) => setDias(Number(e.target.value))}>{[7, 15, 30, 90].map((d) => <option key={d} value={d}>Últimos {d} dias</option>)}</select>
          <select aria-label="CNPJ" className={campoCls} style={{ width: 170 }} value={conta} onChange={(e) => setConta(e.target.value)}><option value="">Todos os CNPJs</option>{eu.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
          <Botao onClick={() => setTv(true)} disabled={!dados}>Modo TV</Botao>
        </>}>
        Painel
      </Titulo>

      <form onSubmit={(e) => { e.preventDefault(); perguntar(pergunta); }} className="mb-8 rounded-2xl border border-[#EAECF0] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)] bg-white p-5">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <MessageSquare className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#00A99D]" aria-hidden />
            <input aria-label="Pergunta ao assistente" className={`${campoCls} h-[44px] pl-10 text-[15px]`} placeholder="Pergunte ao assistente sobre produto, fornecedor, preço ou prazo" value={pergunta} onChange={(e) => setPergunta(e.target.value)} />
          </div>
          <button type="submit" className="flex h-[44px] items-center gap-2 rounded-lg bg-[#0B1A2A] px-5 text-[15px] font-semibold text-white hover:bg-[#1E3550]">Perguntar <Send className="h-4 w-4" aria-hidden /></button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {PERGUNTAS.map((p) => <button key={p} type="button" onClick={() => perguntar(p)} className="rounded-full border border-[#D0D5DD] bg-white px-3.5 py-1.5 text-[13px] text-[#344054] hover:border-[#98A2B3] hover:bg-[#F8F9FB]">{p}</button>)}
        </div>
      </form>

      {tv && <ModoTV conta={conta} onSair={() => setTv(false)} />}
      <Estado erro={erro} carregando={carregando && !dados}>
        <div className={carregando ? "opacity-60" : ""}>
          <Desempenho conta={conta} />
          <Secao titulo="Operação" sub="o robô e a identificação de produto" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            {ind.capturados && (
              <Bloco titulo="Itens capturados por dia" sub={`${fmtNum(ind.capturados.valor)} linhas em ${ind.capturados.serie.length} dias`} link="/os/captura">
                <Serie serie={ind.capturados.serie} />
                <p className="mt-3 text-[13px] text-[#667085]">Última captura: {ind.capturados.ultima_captura ? fmtDataHora(ind.capturados.ultima_captura) : "nenhuma"}{ind.capturados.falhas > 0 && <span className="font-semibold text-[#B42318]"> · {ind.capturados.falhas} falha(s) no período</span>}. Barra laranja: dia com captura muito abaixo do normal.</p>
              </Bloco>
            )}
            {ind.identificacao && (
              <Bloco titulo="Identificação por prefixo do código" link="/os/conferencia">
                {ind.identificacao.disponivel ? (
                  <div className="space-y-4">
                    {ind.identificacao.tabela.slice(0, 5).map((t: J) => (
                      <Barra key={t.prefixo} rotulo={t.prefixo === "sem codigo" ? "sem código" : `${t.prefixo}…`} sub={`${fmtNum(t.linhas)} linhas`} pct={t.pct_certeza} cor={t.pct_certeza < 50 ? "#E0A33A" : "#0B1A2A"} valor={`${fmtNum(t.pct_certeza, 0)}%`} />
                    ))}
                    <p className="text-[13px] text-[#667085]">Percentual identificado com certeza. O restante vai para a conferência manual.</p>
                  </div>
                ) : <Indisponivel i={ind.identificacao} />}
              </Bloco>
            )}
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {ind.estados && (
              <Bloco titulo="Itens em aberto por estado" link="/os">
                <Grande v={fmtNum(ind.estados.valor)} />
                <div className="mt-4 space-y-3">
                  {Object.entries(ABAS).map(([k, r]) => <Barra key={k} rotulo={r} href={`/os?aba=${k}`} pct={ind.estados.valor ? (100 * (ind.estados.abas[k] || 0)) / ind.estados.valor : 0} cor={COR_ABA[k].c} valor={fmtNum(ind.estados.abas[k] || 0)} />)}
                </div>
              </Bloco>
            )}
            {ind.encerra_48h && (
              <Bloco titulo="Encerra nas próximas 48h" link="/os?prazo=48h">
                <Grande v={fmtNum(ind.encerra_48h.valor)} cor="#B42318" />
                <p className="mt-2 text-[13px] text-[#667085]">itens a cotar ou em cotação com prazo curto</p>
              </Bloco>
            )}
          </div>

          {(ind.por_responsavel || ind.declinio_motivos) && <Secao titulo="Equipe" sub="como os itens estão divididos e por que declinamos" />}
          <div className="grid gap-5 md:grid-cols-2">
            {ind.por_responsavel && (
              <Bloco titulo="Itens abertos por responsável" sub={`${fmtNum(ind.por_responsavel.valor)} itens`} link="/os">
                {ind.por_responsavel.tabela.length ? (
                  <div className="space-y-3">
                    {ind.por_responsavel.tabela.slice(0, 8).map((t: J) => <Barra key={t.pessoa} rotulo={t.pessoa} sub={t.em_cotacao ? `${fmtNum(t.em_cotacao)} em cotação` : undefined} pct={ind.por_responsavel.valor ? (100 * t.itens) / ind.por_responsavel.valor : 0} cor={t.pessoa === "Sem responsável" ? "#E0A33A" : "#0B1A2A"} valor={fmtNum(t.itens)} />)}
                  </div>
                ) : <p className="text-[14px] text-[#667085]">Nenhum item em aberto.</p>}
              </Bloco>
            )}
            {ind.declinio_motivos && (
              <Bloco titulo="Declínios por motivo" sub={ind.declinio_motivos.detalhe} link={ind.declinio_motivos.link}>
                {ind.declinio_motivos.disponivel ? (
                  <div className="space-y-3">
                    {ind.declinio_motivos.tabela.map((t: J) => <Barra key={t.motivo} rotulo={t.motivo} pct={(100 * t.itens) / ind.declinio_motivos.valor} cor="#7A5210" valor={fmtNum(t.itens)} />)}
                  </div>
                ) : <Indisponivel i={ind.declinio_motivos} />}
              </Bloco>
            )}
          </div>

          <Secao titulo="Comercial" sub="onde está o dinheiro e onde estamos perdendo" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            {ind.marcas_sem_fornecedor && (
              <section className="rounded-xl border border-[#EAECF0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)]">
                <div className="px-6 pb-3 pt-6"><h3 className="text-[15px] font-semibold">Marcas recorrentes sem fornecedor vinculado</h3><p className="text-[13px] text-[#667085]">{ind.marcas_sem_fornecedor.detalhe}</p></div>
                {ind.marcas_sem_fornecedor.tabela.length ? (
                  <table className="w-full border-collapse">
                    <thead className={theadCls}><tr><th className={th}>Marca</th><th className={`${th} text-right`}>Itens abertos</th><th className={th}></th></tr></thead>
                    <tbody>
                      {ind.marcas_sem_fornecedor.tabela.slice(0, 10).map((t: J) => (
                        <tr key={t.marca} className="border-b border-[#F0F2F5] last:border-0">
                          <td className="px-6 py-3 text-[14px] font-medium">{t.marca}</td>
                          <td className="px-5 py-3 text-right text-[14px] font-semibold tabular-nums">{t.itens}</td>
                          <td className="px-5 py-2.5 text-right"><Link href={`/os?busca=${encodeURIComponent(t.marca)}&sem_fornecedor=1`} className="inline-flex h-8 items-center rounded-lg border border-[#D0D5DD] px-3 text-[13px] font-medium text-[#344054] hover:bg-[#F8F9FB]">Ver itens</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : <p className="px-5 pb-5 text-[14px] text-[#667085]">Nenhuma marca recorrente sem fornecedor.</p>}
              </section>
            )}
            <div className="space-y-5">
              {ind.declinio && (
                <Bloco titulo="Taxa de declínio" sub="itens que a equipe decidiu não cotar" link="/os?situacao=todos&andamento=declinada">
                  {ind.declinio.disponivel ? <><Grande v={`${fmtNum(ind.declinio.valor, 1)}%`} /><p className="mt-2 text-[13px] text-[#667085]">{ind.declinio.detalhe}</p></> : <Indisponivel i={ind.declinio} />}
                </Bloco>
              )}
              {ind.valor_aberto && (
                <Bloco titulo="Valor em aberto" restrito link="/os?ordem=valor">
                  {ind.valor_aberto.disponivel ? <><Grande v={fmtReais(ind.valor_aberto.valor)} /><p className="mt-2 text-[13px] text-[#667085]">{ind.valor_aberto.detalhe}</p></> : <Indisponivel i={ind.valor_aberto} />}
                </Bloco>
              )}
            </div>
          </div>
          {(ind.margem || ind.divergencias || ind.vitoria) && (
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {ind.margem && <Bloco titulo="Margem praticada" restrito>{ind.margem.disponivel ? <><Grande v={`${fmtNum(ind.margem.valor, 1)}%`} /><p className="mt-2 text-[13px] text-[#667085]">{ind.margem.detalhe}</p></> : <Indisponivel i={ind.margem} />}</Bloco>}
              {ind.divergencias && (
                <Bloco titulo="Divergências abertas" restrito link={ind.divergencias.link}>
                  <Grande v={fmtNum(ind.divergencias.valor)} cor={ind.divergencias.valor ? "#7A5210" : undefined} />
                  {ind.divergencias.tabela.map((t: J) => <div key={t.tipo} className="mt-2 flex justify-between text-[14px]"><span>{({ parece_total: "Parece total", divergente: "Preço divergente", sem_preco: "Sem preço" } as J)[t.tipo]}</span><span className="font-semibold">{t.n}</span></div>)}
                </Bloco>
              )}
              {ind.vitoria && <Bloco titulo="Taxa de vitória" restrito>{ind.vitoria.disponivel ? <><Grande v={`${fmtNum(ind.vitoria.valor, 1)}%`} /><p className="mt-2 text-[13px] text-[#667085]">{ind.vitoria.detalhe}</p></> : <Indisponivel i={ind.vitoria} />}</Bloco>}
            </div>
          )}
          <p className="mt-6"><Rotulo>Os números vêm só do que está registrado no sistema</Rotulo></p>
        </div>
      </Estado>
    </>
  );
}

export default function Pagina() {
  return <Suspense fallback={null}><Painel /></Suspense>;
}
