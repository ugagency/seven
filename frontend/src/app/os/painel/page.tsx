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

/** Modo TV: tela cheia para a parede da equipe, no formato do Power BI da Seven. Os slides passam sozinhos
 * (equipe no mês, o dia de hoje e um por cotador), os dados atualizam a cada minuto e os alertas seguem as metas do Admin. */
function ModoTV({ conta, onSair }: { conta: string; onSair: () => void }) {
  const { dados: d, erro, recarregar } = useApi<J>("/os/painel/tv", { conta });
  const [slide, setSlide] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [agora, setAgora] = useState(new Date());
  const pessoas: J[] = d?.pessoas || [];
  const total = 2 + pessoas.length;
  useEffect(() => { const t = setInterval(recarregar, 60000); return () => clearInterval(t); }, [recarregar]);
  useEffect(() => { const t = setInterval(() => setAgora(new Date()), 15000); return () => clearInterval(t); }, []);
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
  const hora = (v?: string) => (v ? new Date(v).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "–");
  const Num = ({ rotulo, v, cor, sub }: { rotulo: string; v: string; cor?: string; sub?: string }) => (
    <div className="rounded-2xl bg-white/[0.06] p-6">
      <div className="text-[17px] font-medium uppercase tracking-wide text-white/60">{rotulo}</div>
      <div className="mt-3 text-[72px] font-semibold leading-none tabular-nums" style={{ color: cor || "#fff" }}>{v}</div>
      {sub && <div className="mt-3 text-[17px] text-white/60">{sub}</div>}
    </div>
  );
  const Medidor = ({ pct }: { pct: number | null }) => (
    <div className="rounded-2xl bg-white/[0.06] p-6">
      <div className="text-[17px] font-medium uppercase tracking-wide text-white/60">Apresentado ao cliente</div>
      <div className="mt-3 text-[72px] font-semibold leading-none tabular-nums text-[#5FE0D4]">{pct != null ? `${fmtNum(pct, 1)}%` : "–"}</div>
      <div className="mt-4 h-4 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-[#00A99D]" style={{ width: `${Math.min(100, pct || 0)}%` }} /></div>
      {d?.metas?.pct_apresentado_min != null && <div className="mt-2 text-[15px] text-white/60">meta {d.metas.pct_apresentado_min}%</div>}
    </div>
  );
  const Barras = ({ itens }: { itens: J[] }) => {
    const max = Math.max(1, ...itens.map((x) => x.linhas));
    return (
      <div className="rounded-2xl bg-white/[0.06] p-6">
        <div className="mb-4 text-[17px] font-medium uppercase tracking-wide text-white/60">Linhas por status no mês</div>
        {itens.length ? itens.map((x) => (
          <div key={x.status} className="mb-3 grid grid-cols-[minmax(0,320px)_1fr_80px] items-center gap-4 text-[20px]">
            <span className="truncate text-right">{x.status}</span>
            <div className="h-5 rounded bg-white/10"><div className="h-full rounded" style={{ width: `${(100 * x.linhas) / max}%`, background: x.status === "Preço apresentado ao cliente" ? "#00A99D" : x.status === "Ainda não cotado" ? "#98A2B3" : "#E0A33A" }} /></div>
            <span className="font-semibold tabular-nums">{fmtNum(x.linhas)}</span>
          </div>
        )) : <div className="text-[20px] text-white/50">Nenhum item com prazo neste mês.</div>}
      </div>
    );
  };
  const titulos = ["Equipe no mês", "Hoje", ...pessoas.map((p) => p.nome)];
  const m = d?.mes, h = d?.hoje;
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-[#0B1A2A] p-10 text-white">
      <div className="mb-6 flex items-baseline justify-between gap-6">
        <div className="text-[30px] font-semibold">Seven OS <span className="text-white/50">· {titulos[s] || "carregando"}</span></div>
        <div className="text-right">
          <div className="text-[38px] font-semibold tabular-nums">{agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div>
          <div className="text-[14px] text-white/50">{pausado ? "pausado (espaço continua)" : "passa sozinho a cada 15 s"} · setas trocam · <button onClick={onSair} className="underline">sair (Esc)</button></div>
        </div>
      </div>
      {erro && <div className="mb-6 rounded-xl bg-[#B42318] px-5 py-3 text-[20px]">{erro}</div>}
      {!!d?.alertas?.length && (
        <div className="mb-6 flex flex-wrap gap-3">
          {d.alertas.map((a: J, i: number) => <div key={i} className={`rounded-xl px-5 py-3 text-[20px] font-semibold ${a.grave ? "bg-[#B42318]" : "bg-[#B54708]"}`}>{a.texto}</div>)}
        </div>
      )}
      {d && s === 0 && m && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-4">
            <Num rotulo="Linhas a trabalhar" v={fmtNum(m.linhas)} sub={nomeMes(m.mes)} />
            <Num rotulo="Apresentadas ao cliente" v={fmtNum(m.apresentadas)} cor="#5FE0D4" sub={m.media_dia != null ? `${fmtNum(m.media_dia, 2)} por dia útil` : undefined} />
            <Medidor pct={m.pct_apresentado} />
            {m.total_orcado != null ? <Num rotulo="Total orçado" v={fmtReais(m.total_orcado)} sub="venda das apresentadas" /> : <Num rotulo="Dias úteis no mês" v={String(m.dias_uteis)} />}
          </div>
          <Barras itens={m.status || []} />
        </div>
      )}
      {d && s === 1 && h && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-4">
            <Num rotulo="Capturados hoje" v={fmtNum(h.capturados)} sub={`última captura às ${hora(h.ultima_captura)}`} />
            <Num rotulo="Apresentadas hoje" v={fmtNum(h.apresentadas)} cor="#5FE0D4" />
            <Num rotulo="Encerram hoje" v={fmtNum(h.encerra_hoje)} cor={h.encerra_hoje ? "#FDA29B" : undefined} sub="ainda a cotar" />
            <Num rotulo="Sem responsável" v={fmtNum(h.sem_responsavel)} cor={h.sem_responsavel ? "#FEC84B" : undefined} sub="a cotar" />
          </div>
          <div className="rounded-2xl bg-white/[0.06] p-6">
            <div className="mb-3 text-[17px] font-medium uppercase tracking-wide text-white/60">Cotadores</div>
            <table className="w-full text-[22px]">
              <thead className="text-left text-[15px] uppercase tracking-wide text-white/50"><tr>
                <th className="py-2">Pessoa</th><th className="text-right">Apresentadas hoje</th><th className="text-right">Em aberto</th><th className="text-right">Encerram hoje</th><th className="text-right">Apresentadas no mês</th><th className="text-right">% apresentado</th>
              </tr></thead>
              <tbody>{pessoas.map((p) => (
                <tr key={p.user_id} className="border-t border-white/10">
                  <td className="py-2.5">{p.nome}</td><td className="text-right font-semibold tabular-nums text-[#5FE0D4]">{fmtNum(p.apresentadas_hoje)}</td>
                  <td className="text-right tabular-nums">{fmtNum(p.abertos)}</td><td className={`text-right tabular-nums ${p.encerra_hoje ? "text-[#FDA29B]" : ""}`}>{fmtNum(p.encerra_hoje)}</td>
                  <td className="text-right tabular-nums">{fmtNum(p.apresentadas)}</td><td className="text-right tabular-nums">{p.pct_apresentado != null ? `${fmtNum(p.pct_apresentado, 1)}%` : "–"}</td>
                </tr>
              ))}{!pessoas.length && <tr><td className="py-3 text-white/50" colSpan={6}>Nenhum item atribuído ainda: distribua na fila para ver cada cotador.</td></tr>}</tbody>
            </table>
          </div>
        </div>
      )}
      {d && s >= 2 && pessoas[s - 2] && (() => {
        const p = pessoas[s - 2];
        return (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-4">
              <Num rotulo="Linhas a trabalhar no mês" v={fmtNum(p.linhas)} />
              <Num rotulo="Apresentadas no mês" v={fmtNum(p.apresentadas)} cor="#5FE0D4" sub={p.media_dia != null ? `${fmtNum(p.media_dia, 2)} por dia útil` : undefined} />
              <Medidor pct={p.pct_apresentado} />
              <Num rotulo="Declinadas no mês" v={fmtNum(p.declinadas)} cor="#FEC84B" />
            </div>
            <div className="grid gap-6 lg:grid-cols-4">
              <Num rotulo="Apresentadas hoje" v={fmtNum(p.apresentadas_hoje)} cor="#5FE0D4" />
              <Num rotulo="Declinadas hoje" v={fmtNum(p.declinadas_hoje)} />
              <Num rotulo="Em aberto" v={fmtNum(p.abertos)} />
              <Num rotulo="Encerram hoje" v={fmtNum(p.encerra_hoje)} cor={p.encerra_hoje ? "#FDA29B" : undefined} />
            </div>
            {!!p.marcas_hoje.length && <div className="rounded-2xl bg-white/[0.06] p-6 text-[22px]"><span className="text-[17px] uppercase tracking-wide text-white/60">Marcas de hoje: </span>{p.marcas_hoje.join(", ")}</div>}
          </div>
        );
      })()}
      {!d && !erro && <div className="text-[24px] text-white/60">Carregando...</div>}
      <div className="mt-8 flex justify-center gap-2">
        {titulos.map((t, i) => <button key={i} aria-label={t} onClick={() => setSlide(i)} className={`h-2.5 rounded-full ${i === s ? "w-10 bg-[#00A99D]" : "w-2.5 bg-white/30"}`} />)}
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
  const chip = (ativo: boolean) => `rounded-lg border px-3 py-1.5 text-[13px] font-medium ${ativo ? "border-[#00756D] bg-[#00A99D] text-white" : "border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F8F9FB]"}`;
  const st: J[] = d?.status || [];
  const maior = Math.max(1, ...st.map((x) => x.linhas));
  return (
    <>
      <Secao titulo="Desempenho" sub="o mesmo quadro do Power BI, pelo prazo do evento no mês" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className={chip(!pessoas.length)} onClick={() => setPessoas([])}>Todos</button>
        {equipe.map((p) => <button key={p.user_id} className={chip(pessoas.includes(p.user_id))} aria-pressed={pessoas.includes(p.user_id)} onClick={() => setPessoas(pessoas.includes(p.user_id) ? pessoas.filter((x) => x !== p.user_id) : [...pessoas, p.user_id])}>{p.nome}</button>)}
        <span className="mx-2 h-6 w-px bg-[#EAECF0]" />
        {(d?.meses || []).slice(0, 6).map((m: string) => <button key={m} className={chip((mes || d?.mes) === m)} onClick={() => setMes(m)}>{nomeMes(m)}</button>)}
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
          <Bloco titulo="Total orçado" sub="venda x quantidade das apresentadas" restrito>{d.total_orcado != null ? <div className="text-[32px] font-semibold tabular-nums">{fmtReais(d.total_orcado)}</div> : <p className="text-[14px] text-[#667085]">Sem permissão para ver valores de venda.</p>}</Bloco>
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
