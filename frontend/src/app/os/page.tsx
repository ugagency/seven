"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useEffect, useState } from "react";
import { Download, Search, SlidersHorizontal } from "lucide-react";
import { ABAS, ANDAMENTOS, Aviso, Botao, COR_ABA, FormDeclinio, api, Etiqueta, EtiquetaAba, Estado, Rotulo, Titulo, baixar, campoCls, diasAte, fmtData, fmtNum, fmtReais, th, theadCls, tomAndamento, useAcao, useApi, useEu, type J } from "./_lib";

const daqui = (dias: number) => new Date(Date.now() + dias * 86400000).toISOString().slice(0, 10);
const dataCurta = (v?: string | null) => (v ? new Date(v + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "sem prazo");
function falta(prazo?: string | null) {
  const d = diasAte(prazo);
  if (d === null) return "";
  if (d < 0) return "encerrado";
  if (d === 0) return "encerra hoje";
  if (d === 1) return "amanhã";
  return `em ${d} dias`;
}

function Kpi({ rotulo, valor, sub, cor, onClick }: { rotulo: string; valor: string; sub?: string; cor?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="rounded-xl border border-[#EAECF0] bg-white px-5 py-5 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(16,24,40,0.08)]">
      <Rotulo>{rotulo}</Rotulo>
      <div className="mt-2 text-[30px] font-semibold leading-none tracking-[-0.02em] tabular-nums" style={{ color: cor || "#101828" }}>{valor}</div>
      {sub && <div className="mt-2 text-[13px] text-[#667085]">{sub}</div>}
    </button>
  );
}

function LinhaLancamento({ item, colunas, aoSalvar }: { item: J; colunas: number; aoSalvar: () => void }) {
  const eu = useEu();
  const acao = useAcao();
  const atual = item.cotacao_atual || {};
  const [forn, setForn] = useState<string>(atual.fornecedor_id ? String(atual.fornecedor_id) : (item.fornecedores_lista?.[0]?.id ? String(item.fornecedores_lista[0].id) : ""));
  const [compra, setCompra] = useState(atual.preco_compra != null ? String(atual.preco_compra).replace(".", ",") : "");
  const [venda, setVenda] = useState(atual.preco_venda != null ? String(atual.preco_venda).replace(".", ",") : "");
  const [declinar, setDeclinar] = useState(false);
  const [ok, setOk] = useState("");
  const n = (v: string) => (v.trim() ? Number(v.replace(/\./g, "").replace(",", ".")) : null);
  const salvar = () => acao.rodar(async () => {
    const r = await api(`/os/itens/${item.id}/cotacoes`, { metodo: "POST", corpo: { fornecedor_id: forn ? Number(forn) : null, preco_compra: n(compra), preco_venda: n(venda) } });
    const ult = (r.cotacoes || []).reduce((a: J | null, b: J) => (a && a.versao > b.versao ? a : b), null);
    const alertas = (ult?.alertas || []).filter((a: J) => a.situacao === "aberto");
    setOk(alertas.length ? "Salvo com alerta: confira na ficha" : "Salvo"); aoSalvar();
  });
  const fechado = !["a_cotar", "em_cotacao", "enviada"].includes(item.andamento);
  return (
    <tr className="border-b border-[#F0F2F5] bg-[#F8FCFB]" onClick={(e) => e.stopPropagation()}>
      <td colSpan={colunas} className="px-6 pb-4 pt-1">
        {declinar ? (
          <FormDeclinio compacto ocupado={acao.ocupado} onCancelar={() => setDeclinar(false)}
            onConfirmar={(categoria, detalhe) => acao.rodar(async () => { await api(`/os/itens/${item.id}/andamento`, { metodo: "PATCH", corpo: { para: "declinada", categoria, motivo: detalhe } }); setDeclinar(false); aoSalvar(); })} />
        ) : fechado ? <span className="text-[13px] text-[#667085]">{ANDAMENTOS[item.andamento]}: sem lançamento.</span> : (
          <form onSubmit={(e) => { e.preventDefault(); salvar(); }} className="flex flex-wrap items-end gap-2">
            <label className="text-[12px] text-[#667085]">Fornecedor
              <select className={`${campoCls} mt-1`} style={{ width: 220 }} value={forn} onChange={(e) => setForn(e.target.value)}>
                <option value="">Sem fornecedor</option>
                {(item.fornecedores_lista || []).map((f: J) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </label>
            {eu.pode("preco_compra.ver") && <label className="text-[12px] text-[#667085]">Compra (un.)<input inputMode="decimal" className={`${campoCls} mt-1`} style={{ width: 120 }} value={compra} onChange={(e) => setCompra(e.target.value)} placeholder="0,00" /></label>}
            {eu.pode("venda.ver") && <label className="text-[12px] text-[#667085]">Venda (un.)<input inputMode="decimal" className={`${campoCls} mt-1`} style={{ width: 120 }} value={venda} onChange={(e) => setVenda(e.target.value)} placeholder="0,00" /></label>}
            <Botao type="submit" variante="primario" disabled={acao.ocupado}>{acao.ocupado ? "Salvando..." : "Salvar"}</Botao>
            {item.andamento !== "enviada" && <Botao type="button" variante="texto" onClick={() => setDeclinar(true)}>Declinar</Botao>}
            {ok && <span className="text-[13px] text-[#027A48]">{ok}</span>}
            {acao.erro && <span className="text-[13px] text-[#B42318]">{acao.erro}</span>}
            {!(item.fornecedores_lista || []).length && <span className="text-[12px] text-[#B54708]">Sem fornecedor vinculado: abra a ficha para buscar ou vincular.</span>}
          </form>
        )}
      </td>
    </tr>
  );
}

function PainelDistribuicao({ selecionados, filtros, aoTerminar }: { selecionados: number[]; filtros: J; aoTerminar: () => void }) {
  const eq = useApi<J>("/os/equipe");
  const dia = useApi<J>("/os/fila/equipe-do-dia");
  const acao = useAcao();
  const [para, setPara] = useState("");
  const [auto, setAuto] = useState(false);
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [redistribuir, setRedistribuir] = useState(false);
  const [res, setRes] = useState("");
  const equipe: J[] = eq.dados?.equipe || [];
  const parar = () => acao.rodar(async () => { await api("/os/fila/equipe-do-dia", { metodo: "DELETE" }); setRes("Distribuição automática parada para hoje. Os itens novos ficam sem responsável."); dia.recarregar(); });
  const abrirAuto = () => { if (!auto && !escolhidos.length && dia.dados?.pessoas?.length) setEscolhidos(dia.dados.pessoas.map((p: J) => p.user_id)); setAuto(!auto); };
  const manual = (uid: string | null) => acao.rodar(async () => {
    const r = await api("/os/fila/distribuir", { metodo: "POST", corpo: { item_ids: selecionados, user_id: uid } });
    setRes(`${r.distribuidos} item(ns) ${uid ? "atribuído(s)" : "sem responsável agora"}${r.sem_acesso_a_filial.length ? `; ${r.sem_acesso_a_filial.length} sem acesso à filial do item` : ""}.`); aoTerminar();
  });
  const automatico = () => acao.rodar(async () => {
    const r = await api("/os/fila/distribuir-automatico", { metodo: "POST", corpo: { user_ids: escolhidos, conta: filtros.conta ? Number(filtros.conta) : null, aba: filtros.aba || null, redistribuir, manter_no_dia: true } });
    setRes(`${r.distribuidos} item(ns) distribuídos: ${r.por_pessoa.map((x: J) => `${x.nome} ${x.itens}`).join(", ")}${r.sem_pessoa_com_acesso ? `; ${r.sem_pessoa_com_acesso} sem ninguém com acesso à filial` : ""}. Os itens que chegarem hoje seguem a mesma regra sozinhos.`);
    setAuto(false); dia.recarregar(); aoTerminar();
  });
  return (
    <div className="mb-2 rounded-xl border border-[#B2DDD9] bg-[#F0FAF9] p-3 text-[14px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-[#00756D]">Divisão dos itens</span>
        {selecionados.length > 0 ? (
          <>
            <span>{selecionados.length} selecionado(s): atribuir a</span>
            <select aria-label="Pessoa" className={campoCls} style={{ width: 220 }} value={para} onChange={(e) => setPara(e.target.value)}>
              <option value="">Escolha a pessoa</option>
              {equipe.map((p) => <option key={p.user_id} value={p.user_id}>{p.nome} ({p.abertos} em aberto)</option>)}
            </select>
            <Botao variante="primario" disabled={!para || acao.ocupado} onClick={() => manual(para)}>Atribuir</Botao>
            <Botao variante="texto" disabled={acao.ocupado} onClick={() => manual(null)}>Tirar responsável</Botao>
          </>
        ) : <span className="text-[#344054]">Marque itens na lista para atribuir a alguém, ou</span>}
        <Botao onClick={abrirAuto}>{dia.dados?.ativa ? "Mudar equipe do dia" : "Distribuir automaticamente"}</Botao>
      </div>
      {dia.dados?.ativa && (
        <div className="mt-2 text-[13px] text-[#344054]">
          <span className="font-semibold">Equipe de hoje, distribuindo sozinha:</span>{" "}
          {dia.dados.pessoas.map((p: J) => `${p.nome} (${p.itens_hoje} itens${p.marcas.length ? `: ${p.marcas.slice(0, 4).join(", ")}${p.marcas.length > 4 ? ` +${p.marcas.length - 4}` : ""}` : ""})`).join("; ")}.{" "}
          <button className="font-semibold text-[#B42318] hover:underline" disabled={acao.ocupado} onClick={parar}>Parar por hoje</button>
        </div>
      )}
      {auto && (
        <div className="mt-3 border-t border-[#B2DDD9] pt-3">
          <p className="text-[13px] text-[#344054]">Os itens a cotar ainda não encerrados{filtros.aba ? ", da aba atual" : ""}{filtros.conta ? ", do CNPJ filtrado" : ""} são divididos por evento: cada evento vai inteiro para uma pessoa, escolhida pela marca com mais itens nele. No mesmo dia, eventos da mesma marca ficam com a mesma pessoa; marca nova do dia vai para quem está com menos itens hoje, evitando quem ficou com ela ontem. Cada item só vai para quem tem acesso à filial dele. As pessoas marcadas viram a equipe do dia: o que o robô capturar depois segue a mesma regra sozinho.</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {equipe.map((p) => (
              <label key={p.user_id} className="flex items-center gap-2"><input type="checkbox" checked={escolhidos.includes(p.user_id)} onChange={() => setEscolhidos(escolhidos.includes(p.user_id) ? escolhidos.filter((x) => x !== p.user_id) : [...escolhidos, p.user_id])} /> {p.nome}</label>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 text-[13px]"><input type="checkbox" checked={redistribuir} onChange={(e) => setRedistribuir(e.target.checked)} /> Refazer a divisão também dos que já têm responsável (ainda a cotar), por exemplo se alguém faltou</label>
          <div className="mt-2"><Botao variante="primario" disabled={!escolhidos.length || acao.ocupado} onClick={automatico}>{acao.ocupado ? "Distribuindo..." : "Distribuir"}</Botao></div>
        </div>
      )}
      {res && <div className="mt-2 text-[13px] text-[#027A48]">{res}</div>}
      {acao.erro && <div className="mt-2 text-[13px] text-[#B42318]">{acao.erro}</div>}
    </div>
  );
}

function Fila() {
  const eu = useEu();
  const router = useRouter();
  const sp = useSearchParams();
  const [f, setF] = useState<J>({
    aba: sp.get("aba") || "",
    busca: sp.get("busca") || "",
    uf: "",
    prefixo: "",
    conta: "",
    situacao: sp.get("situacao") || "abertos",
    andamento: sp.get("andamento") || "",
    prazo_ate: sp.get("prazo_ate") || (sp.get("prazo") === "48h" ? daqui(2) : ""),
    capturado_de: "",
    sem_fornecedor: sp.get("sem_fornecedor") === "1",
    ordem: sp.get("ordem") === "valor" && eu.pode("valor_aberto.ver") ? "valor" : ["evento", "recorrencia", "recentes"].includes(sp.get("ordem") || "") ? sp.get("ordem")! : "prazo",
    responsavel: sp.get("responsavel") || "",
    lancamento: false,
    pagina: 1,
  });
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [tocouResponsavel, setTocouResponsavel] = useState(!!sp.get("responsavel"));
  const podeDistribuir = eu.pode("fila.distribuir");
  const podeLote = eu.pode("fornecedor.vincular");
  const podeSelecionar = podeDistribuir || podeLote;
  const podeLancar = eu.pode("cotacao.lancar");
  const equipe = useApi<J>(podeDistribuir ? "/os/equipe" : null);
  const [busca, setBusca] = useState(f.busca);
  const [mais, setMais] = useState(!!(f.conta || f.andamento || f.capturado_de || f.sem_fornecedor || f.situacao !== "abertos"));
  const muda = (m: J) => setF((a) => ({ ...a, pagina: 1, ...m }));
  const { dados, erro, carregando, recarregar } = useApi<J>("/os/fila", { ...f, lancamento: f.lancamento || undefined, responsavel: f.responsavel || undefined });
  const cartoes = useApi<J>("/os/fila/cartoes");
  // quem cota e ja tem itens atribuidos abre a fila direto na sua parte
  useEffect(() => {
    if (!tocouResponsavel && !podeDistribuir && cartoes.dados?.seus_itens > 0) { setTocouResponsavel(true); setF((a) => ({ ...a, responsavel: "meus", pagina: 1 })); }
  }, [cartoes.dados, tocouResponsavel, podeDistribuir]);
  const marcar = (id: number) => setSelecionados((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  const recarregarTudo = () => { setSelecionados([]); recarregar(); cartoes.recarregar(); equipe.recarregar?.(); };
  const exp = useAcao();
  const paginas = dados ? Math.max(1, Math.ceil(dados.total / 50)) : 1;
  const comValor = eu.pode("valor_aberto.ver");
  const filtrando = f.busca || f.uf || f.prefixo || f.conta || f.andamento || f.prazo_ate || f.capturado_de || f.sem_fornecedor || f.situacao !== "abertos";
  const c = cartoes.dados;

  return (
    <>
      <Titulo sub="Cotações abertas no Coupa da Vale, capturadas pelo robô. Clique num item para abrir a ficha."
        acoes={eu.pode("exportar") && (
          <Botao disabled={exp.ocupado} onClick={() => exp.rodar(() => baixar("/os/fila/exportar", { params: { ...f, pagina: undefined } }, "fila.xlsx"))}>
            <Download className="h-4 w-4" aria-hidden /> {exp.ocupado ? "Gerando…" : "Exportar esta lista"}
          </Botao>
        )}>
        Fila de cotações
      </Titulo>
      {exp.erro && <div className="mb-3"><Aviso tom="ruim">{exp.erro}</Aviso></div>}

      <div className={`mb-6 grid gap-4 ${comValor ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
        <Kpi rotulo="Em aberto" valor={fmtNum(c?.em_aberto) || "–"} sub="itens a cotar ou em cotação" onClick={() => muda({ situacao: "abertos", prazo_ate: "", andamento: "" })} />
        <Kpi rotulo="Seus itens" valor={fmtNum(c?.seus_itens) || "–"} cor="#00756D" sub={c ? `${fmtNum(c.aguardando_voce)} em cotação por você` : "atribuídos a você"} onClick={() => { setTocouResponsavel(true); muda({ situacao: "abertos", responsavel: "meus" }); }} />
        <Kpi rotulo="Encerra em 48h" valor={fmtNum(c?.encerra_48h) || "–"} cor="#B42318" sub="itens com prazo curto" onClick={() => muda({ situacao: "abertos", prazo_ate: daqui(2), ordem: "prazo" })} />
        {comValor && <Kpi rotulo="Valor estimado" valor={c?.valor_estimado != null ? fmtReais(c.valor_estimado).replace(/,\d\d$/, "") : "sem base"} sub={c ? `pelo último preço de venda · ${fmtNum(c.itens_com_valor)} itens` : ""} onClick={() => muda({ ordem: "valor" })} />}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); muda({ busca }); }} className="mb-2 flex flex-wrap gap-2">
        <div className="relative min-w-[260px] flex-[2]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" aria-hidden />
          <input aria-label="Buscar" className={`${campoCls} pl-9`} placeholder="Buscar descrição, código Vale, marca, referência ou evento" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <input aria-label="UF" className={campoCls} style={{ width: 110 }} placeholder="UF: todas" maxLength={2} value={f.uf} onChange={(e) => muda({ uf: e.target.value.toUpperCase() })} />
        <select aria-label="Prefixo do código" className={campoCls} style={{ width: 150 }} value={f.prefixo} onChange={(e) => muda({ prefixo: e.target.value })}>
          <option value="">Prefixo: todos</option>{["13", "15", "16", "35"].map((p) => <option key={p} value={p}>Prefixo {p}…</option>)}
        </select>
        <select aria-label="Prazo" className={campoCls} style={{ width: 160 }} value={f.prazo_ate} onChange={(e) => muda({ prazo_ate: e.target.value })}>
          <option value="">Prazo: qualquer</option><option value={daqui(0)}>Encerra hoje</option><option value={daqui(2)}>Em até 48h</option><option value={daqui(7)}>Em até 7 dias</option>
        </select>
        <select aria-label="Ordenar por" className={campoCls} style={{ width: 180 }} value={f.ordem} onChange={(e) => muda({ ordem: e.target.value })}>
          <option value="evento">Agrupar por evento</option><option value="prazo">Ordenar: prazo</option><option value="recorrencia">Ordenar: recorrência</option><option value="recentes">Ordenar: capturados por último</option>
          {comValor && <option value="valor">Ordenar: valor estimado</option>}
        </select>
        <select aria-label="Responsável" className={campoCls} style={{ width: 200 }} value={f.responsavel} onChange={(e) => { setTocouResponsavel(true); muda({ responsavel: e.target.value }); }}>
          <option value="">Responsável: todos</option><option value="meus">Meus itens</option><option value="sem">Sem responsável</option>
          {(equipe.dados?.equipe || []).map((p: J) => <option key={p.user_id} value={p.user_id}>{p.nome}</option>)}
        </select>
        {podeLancar && <Botao type="button" variante={f.lancamento ? "primario" : "secundario"} onClick={() => muda({ lancamento: !f.lancamento })} aria-pressed={f.lancamento}>{f.lancamento ? "Lançando na lista" : "Lançar preços na lista"}</Botao>}
        <Botao type="button" onClick={() => setMais(!mais)} aria-expanded={mais}><SlidersHorizontal className="h-4 w-4" aria-hidden /> Mais filtros</Botao>
        <button type="submit" className="sr-only">Buscar</button>
      </form>
      {mais && (
        <div className="mb-2 flex flex-wrap items-center gap-3 rounded-xl border border-[#EAECF0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)] p-3">
          <select aria-label="Situação" className={campoCls} style={{ width: 150 }} value={f.situacao} onChange={(e) => muda({ situacao: e.target.value })}>
            <option value="abertos">Em aberto</option><option value="expirados">Expirados</option><option value="todos">Todos</option>
          </select>
          <select aria-label="Andamento" className={campoCls} style={{ width: 190 }} value={f.andamento} onChange={(e) => muda({ andamento: e.target.value, situacao: e.target.value && !["a_cotar", "em_cotacao"].includes(e.target.value) ? "todos" : f.situacao })}>
            <option value="">Qualquer andamento</option>{Object.entries(ANDAMENTOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}<option value="aguardando_pedido">Enviada, aguardando pedido</option><option value="sem_pedido">Perdida (sem pedido no prazo)</option>
          </select>
          <select aria-label="CNPJ" className={campoCls} style={{ width: 170 }} value={f.conta} onChange={(e) => muda({ conta: e.target.value })}>
            <option value="">Todos os CNPJs</option>{eu.contas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </select>
          <label className="flex items-center gap-2 text-[14px]">Capturado desde <input type="date" className={campoCls} style={{ width: 160 }} value={f.capturado_de} onChange={(e) => muda({ capturado_de: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={f.sem_fornecedor} onChange={(e) => muda({ sem_fornecedor: e.target.checked })} /> Só sem fornecedor</label>
        </div>
      )}
      {filtrando && (
        <div className="mb-2 text-[13px]">
          <button className="font-semibold text-[#00756D] hover:underline" onClick={() => { setBusca(""); muda({ busca: "", uf: "", prefixo: "", conta: "", andamento: "", prazo_ate: "", capturado_de: "", sem_fornecedor: false, situacao: "abertos" }); }}>Limpar filtros</button>
        </div>
      )}

      {podeDistribuir && <PainelDistribuicao selecionados={selecionados} filtros={f} aoTerminar={recarregarTudo} />}
      {podeLote && selecionados.length > 0 && <PainelLote key={selecionados.join(",")} selecionados={selecionados} aoTerminar={recarregarTudo} />}
      <div className="mt-2 overflow-hidden rounded-xl border border-[#EAECF0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)]">
        <div role="tablist" aria-label="Abas da fila" className="flex flex-wrap gap-1 border-b border-[#F0F2F5] px-3 py-2.5">
          {[["", "Todos"], ...Object.entries(ABAS)].map(([k, rot]) => {
            const n = dados ? (k ? dados.abas[k] : Object.values(dados.abas as J).reduce((a: number, b: any) => a + b, 0)) : null;
            const sel = f.aba === k;
            return (
              <button key={k} role="tab" aria-selected={sel} onClick={() => muda({ aba: k })}
                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-[14px] font-medium ${sel ? "bg-[#F2F4F7] text-[#101828]" : "text-[#667085] hover:bg-[#F8F9FB] hover:text-[#101828]"}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: k ? COR_ABA[k].c : "#101828" }} aria-hidden />
                {rot} {n !== null && <span className="rounded-full bg-white px-1.5 text-[12px] tabular-nums text-[#667085] ring-1 ring-[#EAECF0]">{fmtNum(n as number)}</span>}
                              </button>
            );
          })}
        </div>
        <div className="overflow-x-auto">
          <Estado erro={erro} carregando={carregando && !dados} vazio={dados && !dados.itens.length && "Nenhum item com esses filtros."}>
            <table className="w-full min-w-[920px] border-collapse">
              <thead className={theadCls}>
                <tr>{podeSelecionar && <th className={`${th} w-10`}><span className="sr-only">Selecionar</span><input type="checkbox" aria-label="Selecionar todos da página" checked={!!dados?.itens.length && dados.itens.every((i: J) => selecionados.includes(i.id))} onChange={(e) => setSelecionados(e.target.checked ? dados!.itens.map((i: J) => i.id) : [])} /></th>}<th className={th}>Item</th><th className={th}>O que já sabemos</th><th className={th}>Encerra</th><th className={th}>Estado</th>{comValor && <th className={`${th} whitespace-nowrap text-right`}>Valor est.</th>}</tr>
              </thead>
              <tbody className={carregando ? "opacity-60" : ""}>
                {dados?.itens.map((i: J, n: number) => {
                  const abreEvento = f.ordem === "evento" && (n === 0 || dados.itens[n - 1].numero_evento !== i.numero_evento);
                  const doEvento: J[] = abreEvento ? dados.itens.filter((x: J) => x.numero_evento === i.numero_evento) : [];
                  const d = diasAte(i.prazo);
                  const urgente = d !== null && d <= 2 && !i.expirado;
                  const p = i.produto;
                  const sub = [[p.fabricante, p.referencia].filter(Boolean).join(" / "), p.codigos[0] && `${p.codigos[0]}${p.codigos.length > 1 ? ` +${p.codigos.length - 1} códigos` : ""}`, i.uf, `${fmtNum(i.quantidade)} ${(i.unidade || "").split("-")[0].toLowerCase()}`].filter(Boolean).join(" · ");
                  return (
                    <Fragment key={i.id}>
                    {abreEvento && (
                      <tr className="border-b border-[#EAECF0] bg-[#F8F9FB]">
                        {podeSelecionar && <td className="py-2 pl-4"><input type="checkbox" aria-label={`Selecionar os itens do evento ${i.numero_evento}`}
                          checked={doEvento.every((x) => selecionados.includes(x.id))}
                          onChange={(e) => setSelecionados(e.target.checked ? [...new Set([...selecionados, ...doEvento.map((x) => x.id)])] : selecionados.filter((x) => !doEvento.some((y) => y.id === x)))} /></td>}
                        <td colSpan={comValor ? 5 : 4} className="py-2 pl-6 pr-4 text-[13px]">
                          <Link prefetch={false} href={`/os/evento/${encodeURIComponent(i.numero_evento)}`} className="font-semibold text-[#101828] hover:text-[#00756D]">Evento {i.numero_evento}</Link>
                          <span className="text-[#667085]"> · {(i.itens_no_evento ?? 1) > 1 ? `${i.itens_no_evento} itens${doEvento.length < (i.itens_no_evento ?? 1) ? ` (${doEvento.length} nesta lista)` : ""}` : "item único"}
                            {doEvento.some((x) => x.prazo) && ` · encerra ${fmtData(doEvento.map((x) => x.prazo).filter(Boolean).sort()[0])}`}</span>
                        </td>
                      </tr>
                    )}
                    <tr onClick={() => router.push(`/os/item/${i.id}`)} className={`cursor-pointer border-b border-[#F0F2F5] last:border-0 hover:bg-[#F8F9FB] ${selecionados.includes(i.id) ? "bg-[#F0FAF9]" : ""}`}>
                      {podeSelecionar && <td className="py-4 pl-4 align-top" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Selecionar ${i.produto.nome}`} checked={selecionados.includes(i.id)} onChange={() => marcar(i.id)} /></td>}
                      <td className="py-4 pl-6 pr-4 align-top">
                                                <Link prefetch={false} href={`/os/item/${i.id}`} onClick={(e) => e.stopPropagation()} className="text-[14px] font-semibold text-[#101828] hover:text-[#00756D]">{p.nome}</Link>
                        <div className="mt-1 text-[13px] text-[#667085]">{sub}</div>
                        <div className="mt-1 text-[12px] text-[#98A2B3]">
                          <Link prefetch={false} href={`/os/evento/${encodeURIComponent(i.numero_evento)}`} onClick={(e) => e.stopPropagation()}
                            className="mr-1 inline-flex items-center rounded-md border border-[#D0D5DD] bg-white px-1.5 py-0.5 font-medium text-[#344054] hover:border-[#00A99D] hover:text-[#00756D]"
                            title="Abrir o evento com todos os itens">
                            Evento {i.numero_evento}{(i.itens_no_evento ?? 1) > 1 ? ` · ${i.itens_no_evento} itens` : " · item único"}
                          </Link>
                          {i.contas.map((x: number) => eu.nomeConta(x)).join(" e ")}{i.linhas > 1 && ` · ${i.linhas} linhas deste produto`}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top text-[14px]">
                        {i.fornecedores ? <div className="font-semibold">{i.fornecedores} fornecedor{i.fornecedores > 1 ? "es" : ""} vinculado{i.fornecedores > 1 ? "s" : ""}</div>
                          : p.nivel === "conferir" ? <div className="font-semibold text-[#4E3878]">conferir identificação</div>
                          : <div className="text-[#344054]">buscando</div>}
                        <div className="mt-0.5 text-[13px] text-[#667085]">
                          {i.ocorrencias > 1 ? `${i.ocorrencias} aparições` : "sem histórico"}{!i.fornecedores && i.ocorrencias > 1 && " · sem fornecedor vinculado"}
                        </div>
                        {i.declinios > 0 && <div className="mt-1"><Etiqueta tom="alerta">declinado {i.declinios}x</Etiqueta></div>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <div className={`text-[14px] font-semibold tabular-nums ${urgente || i.expirado ? "text-[#B42318]" : ""}`}>{dataCurta(i.prazo)}</div>
                        <div className={`text-[13px] ${urgente ? "text-[#B42318]" : "text-[#667085]"}`}>{falta(i.prazo)}</div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-col items-start gap-1">
                          {i.expirado ? <Etiqueta tom="ruim">Expirada</Etiqueta> : i.sem_pedido ? <Etiqueta tom="ruim">Perdida</Etiqueta> : i.andamento !== "a_cotar" ? <Etiqueta tom={tomAndamento(i.andamento)}>{ANDAMENTOS[i.andamento]}</Etiqueta> : <EtiquetaAba aba={i.aba} />}
                          {i.responsavel && <span className="text-[12px] text-[#667085]">{i.andamento === "em_cotacao" ? "em cotação por" : "com"} {i.responsavel}</span>}
                        </div>
                      </td>
                      {comValor && <td className="whitespace-nowrap px-5 py-4 text-right align-top text-[14px] font-semibold tabular-nums">{i.valor_estimado != null ? fmtReais(i.valor_estimado) : <span className="font-normal text-[#98A2B3]">–</span>}</td>}
                    </tr>
                    {f.lancamento && <LinhaLancamento item={i} colunas={4 + (comValor ? 1 : 0) + (podeSelecionar ? 1 : 0)} aoSalvar={recarregarTudo} />}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </Estado>
        </div>
      </div>

      {dados && dados.total > 0 && (
        <div className="mt-4 flex items-center justify-between text-[14px] text-[#667085]">
          <span>{fmtNum(dados.total)} itens · página {f.pagina} de {paginas}</span>
          <div className="flex gap-2">
            <Botao disabled={f.pagina <= 1} onClick={() => setF((a) => ({ ...a, pagina: a.pagina - 1 }))}>Anterior</Botao>
            <Botao disabled={f.pagina >= paginas} onClick={() => setF((a) => ({ ...a, pagina: a.pagina + 1 }))}>Próxima</Botao>
          </div>
        </div>
      )}
    </>
  );
}

// Pedido de cotacao em lote: os itens marcados viram um e-mail por fornecedor vinculado, com todos os itens dele.
function PainelLote({ selecionados, aoTerminar }: { selecionados: number[]; aoTerminar: () => void }) {
  const acao = useAcao();
  const [prev, setPrev] = useState<J | null>(null);
  const [marcados, setMarcados] = useState<number[]>([]);
  const [aberto, setAberto] = useState<number | null>(null);
  const [feito, setFeito] = useState<J[] | null>(null);
  // padrao: o e-mail leva todos os itens marcados; desligado, cada fornecedor recebe so os itens que atende
  const [todos, setTodos] = useState(true);
  const [extras, setExtras] = useState<J[]>([]);
  const [busca, setBusca] = useState("");
  const achados = useApi<J>(busca.trim().length >= 3 ? "/os/fornecedores" : null, { busca: busca.trim(), com_contato: true });
  const corpo = (mais: J = {}) => ({ item_ids: selecionados, todos_itens: todos, extra_fornecedor_ids: extras.map((x) => x.id), ...mais });
  const montar = (marcar: number[] | null) => acao.rodar(async () => {
    const r = await api("/os/lote/pedidos", { metodo: "POST", corpo: corpo() });
    setPrev(r); setFeito(null);
    setMarcados(marcar ?? r.rascunhos.filter((x: J) => x.para).map((x: J) => x.fornecedor_id));
  });
  const ver = () => montar(null);
  const registrar = () => acao.rodar(async () => {
    const r = await api("/os/lote/pedidos", { metodo: "POST", corpo: corpo({ registrar: true, fornecedor_ids: marcados }) });
    setFeito(r.registrados); aoTerminar();
  });
  useEffect(() => { if (prev && !feito) montar(marcados); }, [todos, extras.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const mailto = (x: J) => `mailto:${encodeURIComponent(x.para || "")}?subject=${encodeURIComponent(x.assunto)}&body=${encodeURIComponent(x.texto)}`;
  const res = (fid: number) => feito?.find((y) => y.fornecedor_id === fid);
  if (!prev) return (
    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#EAECF0] bg-white p-3 text-[14px]">
      <span className="font-semibold text-[#101828]">Pedido de cotação em lote</span>
      <span className="text-[#667085]">{selecionados.length} item(ns) marcados viram um e-mail por fornecedor, com todos os itens que ele atende.</span>
      <Botao variante="primario" disabled={acao.ocupado} onClick={ver}>Montar os e-mails</Botao>
      {acao.erro && <Aviso tom="ruim">{acao.erro}</Aviso>}
    </div>
  );
  return (
    <div className="mb-2 rounded-xl border border-[#EAECF0] bg-white p-3 text-[14px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-[#101828]">Pedido de cotação em lote</span>
        <span className="text-[#667085]">{prev.rascunhos.length} fornecedor(es) para {selecionados.length} item(ns){prev.envio_direto ? " · o sistema envia" : " · registra e você abre cada e-mail"}</span>
        <Botao variante="texto" onClick={() => { setPrev(null); setFeito(null); }}>Fechar</Botao>
      </div>
      {acao.erro && <div className="mt-2"><Aviso tom="ruim">{acao.erro}</Aviso></div>}
      {!feito && (
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2"><input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} />
            Cada e-mail leva todos os {selecionados.length} itens marcados</label>
          <div className="relative">
            <input aria-label="Adicionar fornecedor" placeholder="Adicionar fornecedor (nome)" className={campoCls} style={{ width: 260 }} value={busca} onChange={(e) => setBusca(e.target.value)} />
            {busca.trim().length >= 3 && (achados.dados?.fornecedores || []).length > 0 && (
              <ul className="absolute z-10 mt-1 max-h-60 w-[320px] overflow-auto rounded-lg border border-[#EAECF0] bg-white shadow">
                {(achados.dados?.fornecedores || []).slice(0, 8).map((f: J) => (
                  <li key={f.id}><button type="button" className="w-full px-3 py-2 text-left hover:bg-[#F0FAF9]"
                    onClick={() => { if (!extras.some((x) => x.id === f.id)) { setExtras([...extras, f]); setMarcados((m) => [...m, f.id]); } setBusca(""); }}>
                    {f.nome}<span className="block text-[12px] text-[#667085]">{f.vendedor_email || f.email || "sem e-mail"}</span></button></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <table className="mt-2 w-full">
        <thead className={theadCls}><tr><th className={`${th} w-10`}><span className="sr-only">Incluir</span></th><th className={th}>Fornecedor</th><th className={th}>Para</th><th className={th}>Itens</th><th className={th}></th></tr></thead>
        <tbody>
          {prev.rascunhos.map((x: J) => {
            const r = res(x.fornecedor_id);
            return (
              <Fragment key={x.fornecedor_id}>
                <tr className="border-t border-[#F0F2F5]">
                  <td className="py-2 pl-4"><input type="checkbox" aria-label={`Incluir ${x.fornecedor}`} disabled={!!feito || (prev.envio_direto && !x.para)}
                    checked={marcados.includes(x.fornecedor_id)} onChange={() => setMarcados(marcados.includes(x.fornecedor_id) ? marcados.filter((y) => y !== x.fornecedor_id) : [...marcados, x.fornecedor_id])} /></td>
                  <td className="px-4 py-2 font-medium">{x.fornecedor}</td>
                  <td className="px-4 py-2 text-[#344054]">{x.para || <span className="text-[#B42318]">sem e-mail</span>}</td>
                  <td className="px-4 py-2">{x.item_ids.length}</td>
                  <td className="px-4 py-2 text-right">
                    {r ? (r.ok ? (r.enviado ? <span className="text-[#067647]">Enviado</span> : <a className="font-semibold text-[#00756D] hover:underline" href={mailto(x)}>Registrado: abrir o e-mail</a>)
                      : <span className="text-[#B42318]">{r.erro}</span>)
                      : <Botao variante="texto" onClick={() => setAberto(aberto === x.fornecedor_id ? null : x.fornecedor_id)}>{aberto === x.fornecedor_id ? "Esconder texto" : "Ver texto"}</Botao>}
                  </td>
                </tr>
                {aberto === x.fornecedor_id && <tr><td colSpan={5} className="px-4 pb-3"><div className="text-[13px] font-semibold">{x.assunto}</div><pre className="mono mt-1 whitespace-pre-wrap rounded-lg bg-[#F8F9FB] p-3 text-[12.5px]">{x.texto}</pre></td></tr>}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {prev.sem_fornecedor.length > 0 && <p className="mt-2 text-[13px] text-[#B54708]">{prev.sem_fornecedor.length} item(ns) sem fornecedor vinculado ficaram de fora: {prev.sem_fornecedor.slice(0, 5).map((i: J) => i.nome).join("; ")}{prev.sem_fornecedor.length > 5 ? "..." : ""}</p>}
      {!feito && <div className="mt-3"><Botao variante="primario" disabled={acao.ocupado || !marcados.length} onClick={registrar}>
        {prev.envio_direto ? `Enviar ${marcados.length} e-mail(s)` : `Registrar ${marcados.length} pedido(s)`}</Botao></div>}
    </div>
  );
}

export default function Pagina() {
  return <Suspense fallback={null}><Fila /></Suspense>;
}
