"use client";
 
import Link from "next/link";
import { useState } from "react";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Estado, Titulo, api, campoCls, fmtData, fmtNum, textoPrazo, useAcao, useApi, useEu, type J } from "../_lib";

function Caso({ p, feito }: { p: J; feito: () => void }) {
  const eu = useEu();
  const acao = useAcao();
  const [modo, setModo] = useState<"" | "associar" | "novo">("");
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState({ nome: p.nome, fabricante: p.fabricante || "", referencia: "" });
  const achados = useApi<J[]>(modo === "associar" && busca.trim().length >= 2 ? "/os/produtos" : null, { busca });
  const pode = eu.pode("identificacao.resolver");
  const decidir = (corpo: J) => acao.rodar(async () => { await api(`/os/conferencia/${p.id}`, { metodo: "POST", corpo }); feito(); });
  const [ia, setIa] = useState<J | null>(p.sugestao_ia ? { sugestao: p.sugestao_ia, confianca: p.sugestao_ia.confianca, motivo: p.sugestao_ia.motivo, pronta: true } : null);
  const pedirIa = () => acao.rodar(async () => setIa(await api(`/os/conferencia/${p.id}/sugestao-ia`, { metodo: "POST" })));

  return (
    <Cartao>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-[#0B1A2A]">{p.nome}</div>
          {p.ia_tipo && <div className="text-[12px] text-[#6941C6]">IA leu: {p.ia_tipo}{p.ia_especificacao ? ` · ${p.ia_especificacao}` : ""} (descrição insuficiente para identificar sozinha)</div>}
          <p className="mt-1 break-words text-[14px] leading-relaxed text-[#344054] [overflow-wrap:anywhere]">{p.descricao || "Sem descrição na captura."}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {(p.codigos || []).map((c: string) => <Etiqueta key={c}>cód. {c}</Etiqueta>)}
            <Etiqueta tom="alerta">{fmtNum(p.abertos)} item(ns) aberto(s)</Etiqueta>
            <Etiqueta>{p.ocorrencias} aparição(ões)</Etiqueta>
            {p.proximo_prazo && <Etiqueta>{fmtData(p.proximo_prazo)} · {textoPrazo(p.proximo_prazo)}</Etiqueta>}
          </div>
        </div>
        <Link href={`/os/item/${p.item_id}`} className="text-[14px] font-medium text-[#00756D] hover:underline">Abrir ficha</Link>
      </div>
      {acao.erro && <div className="mt-2"><Aviso tom="ruim">{acao.erro}</Aviso></div>}
      {pode ? (
        <div className="mt-3 border-t border-[#F0F2F5] pt-3">
          <div className="flex flex-wrap gap-2">
            <Botao variante={modo === "associar" ? "primario" : "secundario"} onClick={() => setModo(modo === "associar" ? "" : "associar")}>É um produto que já existe</Botao>
            <Botao variante={modo === "novo" ? "primario" : "secundario"} onClick={() => setModo(modo === "novo" ? "" : "novo")}>É um produto novo</Botao>
            <Botao variante="texto" disabled={acao.ocupado} onClick={() => decidir({ acao: "nao_identificavel" })}>Não dá para identificar</Botao>
            <Botao variante="texto" disabled={acao.ocupado} onClick={pedirIa}>{acao.ocupado && !ia ? "Consultando a IA..." : "Pedir sugestão da IA"}</Botao>
          </div>
          {ia && (
            <div className="mt-3 rounded-lg border border-[#E9D7FE] bg-[#F9F5FF] p-3 text-[14px]" role="status">
              {ia.sugestao ? (
                <>
                  <div className="font-medium text-[#42307D]">A IA acha que é o mesmo produto que: {ia.sugestao.nome}</div>
                  <div className="text-[13px] text-[#53389E]">
                    {[ia.sugestao.fabricante, ia.sugestao.referencia].filter(Boolean).join(" · ")}{(ia.sugestao.codigos || []).length ? ` · cód. ${ia.sugestao.codigos.join(", ")}` : ""} · confiança {ia.confianca}
                  </div>
                  {ia.motivo && <p className="mt-1 text-[13px] text-[#53389E]">{ia.motivo}</p>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Botao variante="primario" disabled={acao.ocupado} onClick={() => decidir({ acao: "associar", destino_id: ia.sugestao.id, motivo: "sugestão da IA confirmada" })}>Confirmar e juntar</Botao>
                    <Botao variante="texto" onClick={() => setIa(null)}>Não é este</Botao>
                  </div>
                </>
              ) : <div className="text-[#53389E]">{ia.motivo || "A IA não encontrou um produto cadastrado que seja a mesma peça."}</div>}
              <p className="mt-2 text-[12px] text-[#6941C6]">{ia.pronta ? "Sugestão preparada automaticamente. " : ""}A IA compara com até 15 produtos parecidos do cadastro. Nada é juntado sem a sua confirmação.</p>
            </div>
          )}
          {modo === "associar" && (
            <div className="mt-3">
              <Campo rotulo="Buscar o produto certo (nome, referência ou código)"><input autoFocus className={campoCls} value={busca} onChange={(e) => setBusca(e.target.value)} /></Campo>
              <ul className="mt-1 max-h-56 divide-y divide-[#F0F2F5] overflow-auto border border-[#EAECF0] empty:hidden">
                {(achados.dados || []).filter((a) => a.id !== p.id).map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[14px]">
                    <span>{a.nome} <span className="text-[12px] text-[#667085]">{[a.fabricante, a.referencia].filter(Boolean).join(" · ")} · cód. {(a.codigos || []).join(", ") || "sem código"} · {a.ocorrencias} aparições</span></span>
                    <Botao disabled={acao.ocupado} onClick={() => decidir({ acao: "associar", destino_id: a.id })}>Juntar a este</Botao>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {modo === "novo" && (
            <form onSubmit={(e) => { e.preventDefault(); decidir({ acao: "novo_produto", ...novo }); }} className="mt-3 grid gap-2 md:grid-cols-4">
              <div className="md:col-span-2"><Campo rotulo="Nome do produto"><input required className={campoCls} value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} /></Campo></div>
              <Campo rotulo="Fabricante"><input className={campoCls} value={novo.fabricante} onChange={(e) => setNovo({ ...novo, fabricante: e.target.value })} /></Campo>
              <Campo rotulo="Referência"><input className={campoCls} value={novo.referencia} onChange={(e) => setNovo({ ...novo, referencia: e.target.value })} /></Campo>
              <div><Botao type="submit" variante="primario" disabled={acao.ocupado}>Confirmar produto</Botao></div>
            </form>
          )}
        </div>
      ) : <p className="mt-3 text-[12px] text-[#667085]">Seu perfil não resolve conferências.</p>}
    </Cartao>
  );
}

function Duplicados() {
  const eu = useEu();
  const pode = eu.pode("identificacao.resolver");
  const { dados, erro, carregando, recarregar } = useApi<J>("/os/conferencia/duplicados");
  const [aberto, setAberto] = useState(false);
  const [autos, setAutos] = useState(false);
  const [pag, setPag] = useState(1);
  const au = useApi<J>(autos ? "/os/conferencia/juncoes-automaticas" : null, { pagina: pag });
  const acao = useAcao();
  const [destino, setDestino] = useState<Record<string, number>>({});
  const [progresso, setProgresso] = useState("");
  const semParecer = (dados?.grupos || []).filter((g: J) => !g.veredito).length;
  if (erro) return <Aviso tom="ruim">{erro}</Aviso>;
  if (carregando && !dados) return null;
  return (
    <Cartao titulo="Mesma peça com códigos diferentes">
      <p className="text-[14px] text-[#344054]">
        Cadastros sem código Vale com a mesma descrição completa ou a mesma referência de um cadastro com código são juntados sozinhos:
        {" "}<b>{fmtNum(dados?.juncoes_automaticas)}</b> junções automáticas, cada uma pode ser desfeita.{" "}
        <button className="font-semibold text-[#00756D] hover:underline" onClick={() => setAutos(!autos)}>{autos ? "Esconder" : "Ver as junções"}</button>
      </p>
      {autos && au.dados && (
        <div className="mt-3 rounded-lg border border-[#EAECF0]">
          {au.dados.juncoes.map((j: J) => (
            <div key={j.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0F2F5] px-4 py-3 text-[13px] last:border-0">
              <div className="min-w-0 flex-1">
                <div className="text-[#667085]">{j.motivo.replace("automatico: ", "")} · {j.linhas} linha(s), {j.historico} da planilha</div>
                <div className="truncate">{j.origem_descricao}</div>
                <div className="font-medium">entrou em: {j.destino_nome} {j.destino_codigos?.length ? `(${j.destino_codigos.join(", ")})` : ""}</div>
              </div>
              {pode && <Botao variante="texto" disabled={acao.ocupado} onClick={() => acao.rodar(async () => { await api(`/os/juncoes/${j.id}/desfazer`, { metodo: "POST" }); au.recarregar(); recarregar(); })}>Desfazer</Botao>}
            </div>
          ))}
          <div className="flex justify-end gap-2 px-4 py-2">
            <Botao disabled={pag <= 1} onClick={() => setPag(pag - 1)}>Anterior</Botao>
            <Botao disabled={pag * 30 >= au.dados.total} onClick={() => setPag(pag + 1)}>Próxima</Botao>
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-[14px]">
        <span><b>{fmtNum(dados?.grupos?.length)}</b> grupo(s) com códigos Vale diferentes para conferir: podem ser a mesma peça ou medidas e modelos diferentes, por isso não juntam sozinhos.</span>
        <Botao onClick={() => setAberto(!aberto)}>{aberto ? "Esconder" : "Conferir"}</Botao>
        {pode && dados?.ia && semParecer > 0 && <Botao disabled={acao.ocupado} onClick={() => acao.rodar(async () => {
          let falta = semParecer;
          setProgresso(`0 de ${semParecer}`);
          for (let volta = 0; falta > 0 && volta < 20; volta++) {
            const r = await api("/os/conferencia/duplicados/ia", { metodo: "POST" });
            falta = r.restantes;
            setProgresso(`${semParecer - falta} de ${semParecer}`);
            if (!r.processados) break;
          }
          setProgresso(""); recarregar();
        })}>{acao.ocupado ? `Consultando a IA... ${progresso}` : `Pedir parecer da IA para todos (${semParecer})`}</Botao>}
      </div>
      {acao.erro && <div className="mt-2"><Aviso tom="ruim">{acao.erro}</Aviso></div>}
      {aberto && (
        <div className="mt-3 space-y-3">
          {(dados?.grupos || []).map((g: J) => {
            const v = g.veredito;
            const dest = destino[g.chave] ?? g.produtos[0].id;
            return (
              <div key={g.chave} className="rounded-lg border border-[#EAECF0] p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px]">
                  <Etiqueta>{g.tipo}</Etiqueta>
                  {v ? <Etiqueta tom={v.mesma_peca ? "bom" : "ruim"}>IA: {v.mesma_peca ? "mesma peça" : "peças diferentes"} ({v.confianca})</Etiqueta> : <span className="text-[#667085]">sem parecer da IA</span>}
                  {v?.motivo && <span className="text-[#344054]">{v.motivo}</span>}
                </div>
                <div className="space-y-2">
                  {g.produtos.map((p: J) => (
                    <label key={p.id} className="flex gap-3 text-[13px]">
                      {pode && <input type="radio" name={`d-${g.chave}`} checked={dest === p.id} onChange={() => setDestino({ ...destino, [g.chave]: p.id })} aria-label="Manter este cadastro" />}
                      <span className="min-w-0">
                        <span className="font-semibold">{(p.codigos || []).join(", ") || "sem código"}</span>
                        <span className="text-[#667085]"> · {fmtNum(p.ocorrencias)} item(ns){p.ultimo_preco_planilha ? ` · planilha até R$ ${fmtNum(p.ultimo_preco_planilha, 2)}` : ""}</span>
                        <span className="block text-[#344054]">{p.descricao}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {pode && (
                  <div className="mt-3 flex gap-2">
                    <Botao variante="primario" disabled={acao.ocupado} onClick={() => acao.rodar(async () => { await api(`/os/conferencia/duplicados/${g.chave}/juntar`, { metodo: "POST", corpo: { destino_id: dest } }); recarregar(); })}>Mesma peça: juntar no marcado</Botao>
                    <Botao disabled={acao.ocupado} onClick={() => acao.rodar(async () => { await api(`/os/conferencia/duplicados/${g.chave}/diferentes`, { metodo: "POST" }); recarregar(); })}>São peças diferentes</Botao>
                  </div>
                )}
              </div>
            );
          })}
          {!dados?.grupos?.length && <p className="text-[14px] text-[#667085]">Nada para conferir.</p>}
        </div>
      )}
    </Cartao>
  );
}

export default function Conferencia() {
  const [pagina, setPagina] = useState(1);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("");
  const { dados, erro, carregando, recarregar } = useApi<J>("/os/conferencia", { pagina, busca: filtro });
  const eu = useEu();
  const st = useApi<J>(eu.pode("identificacao.resolver") ? "/os/admin/ia/status" : null);
  const acao = useAcao();
  return (
    <>
      <Titulo sub="Produtos com item em aberto cuja descrição não basta para identificar a peça. O sistema não força identificação; a decisão vale para as próximas vezes.">Conferência manual</Titulo>
      <form onSubmit={(e) => { e.preventDefault(); setPagina(1); setFiltro(busca); }} className="mb-3 flex max-w-xl gap-2">
        <input aria-label="Buscar" className={campoCls} placeholder="Filtrar pela descrição" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Botao type="submit">Filtrar</Botao>
      </form>
      {st.dados && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-[#E9D7FE] bg-[#F9F5FF] px-4 py-3 text-[14px] text-[#53389E]">
          <span>
            Identificação com IA: <b>{fmtNum(st.dados.identificados_pela_ia)}</b> produto(s) identificados e retirados da conferência
            {st.dados.pendentes > 0 ? <> · <b>{fmtNum(st.dados.pendentes)}</b> aguardando leitura (roda sozinho a cada minuto)</> : " · nada pendente"}
            {st.dados.sugestoes_prontas > 0 && <> · <b>{fmtNum(st.dados.sugestoes_prontas)}</b> com sugestão pronta abaixo</>}
          </span>
          {st.dados.pendentes > 0 && st.dados.ia_configurada && (
            <Botao disabled={acao.ocupado} onClick={() => acao.rodar(async () => { await api("/os/admin/ia/processar", { metodo: "POST" }); st.recarregar(); recarregar(); })}>{acao.ocupado ? "Processando..." : "Processar agora"}</Botao>
          )}
          {!st.dados.ia_configurada && <span>A IA ainda não está configurada neste ambiente.</span>}
          {acao.erro && <span className="text-[#B42318]">{acao.erro}</span>}
        </div>
      )}
      <div className="mb-4"><Duplicados /></div>
      <Estado erro={erro} carregando={carregando && !dados} vazio={dados && !dados.produtos.length && "Nada para conferir agora."}>
        <p className="mb-2 text-[14px] text-[#667085]">{fmtNum(dados?.total)} produto(s) aguardando decisão.</p>
        <div className="space-y-3">{dados?.produtos.map((p: J) => <Caso key={p.id} p={p} feito={recarregar} />)}</div>
        {dados && dados.total > 30 && (
          <div className="mt-3 flex justify-end gap-2">
            <Botao disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>Anterior</Botao>
            <Botao disabled={pagina * 30 >= dados.total} onClick={() => setPagina(pagina + 1)}>Próxima</Botao>
          </div>
        )}
      </Estado>
    </>
  );
}
