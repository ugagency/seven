"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Mail, Search } from "lucide-react";
import { ANDAMENTOS, Aviso, SeletorContato, Botao, Campo, Cartao, Etiqueta, EtiquetaAba, Estado, Titulo, api, campoCls, fmtData, fmtDataHora, fmtNum, linkCoupa, VaiCotar, td, textoPrazo, th, theadCls, tomAndamento, useAcao, useApi, useEu, type J } from "../../_lib";

export default function Evento() {
  const { numero } = useParams<{ numero: string }>();
  const evento = decodeURIComponent(numero);
  const eu = useEu();
  const ev = useApi<J>(`/os/eventos/${encodeURIComponent(evento)}`);
  const acao = useAcao();
  const [marcados, setMarcados] = useState<Record<number, number[]>>({});
  const [extras, setExtras] = useState<J[]>([]);
  const [buscaF, setBuscaF] = useState("");
  const achados = useApi<J>(buscaF.trim().length >= 2 ? "/os/fornecedores" : null, { busca: buscaF });
  const [rasc, setRasc] = useState<J | null>(null);
  const [feito, setFeito] = useState("");
  const [vaiCotar, setVaiCotar] = useState(false);

  const d = ev.dados;
  if (!d) return <Estado erro={ev.erro} carregando={ev.carregando} />;
  const podeVincular = eu.pode("fornecedor.vincular");
  const nomeItem: Record<number, string> = Object.fromEntries(d.itens.map((i: J) => [i.id, i.nome]));
  const fornecedores: J[] = [...d.fornecedores, ...extras.filter((x) => !d.fornecedores.some((f: J) => f.id === x.id))];
  const semFornecedor = d.itens.filter((i: J) => !i.fornecedores);
  const escolhidos = (f: J): number[] => marcados[f.id] ?? f.atende ?? [];
  const alternar = (f: J, item: number) => {
    const atual = escolhidos(f);
    setMarcados({ ...marcados, [f.id]: atual.includes(item) ? atual.filter((x) => x !== item) : [...atual, item] });
  };
  const preparar = (f: J, contato_id?: number, ids?: number[]) => acao.rodar(async () => {
    setFeito("");
    const item_ids = ids || escolhidos(f);
    const r = await api(`/os/eventos/${encodeURIComponent(evento)}/solicitacoes`, { metodo: "POST", corpo: { fornecedor_id: f.id, item_ids, contato_id } });
    setRasc({ ...r, fornecedor: f, item_ids });
  });
  const registrar = () => acao.rodar(async () => {
    const r = await api(`/os/eventos/${encodeURIComponent(evento)}/solicitacoes`, { metodo: "POST", corpo: {
      fornecedor_id: rasc!.fornecedor.id, item_ids: rasc!.item_ids, contato_id: rasc!.contato_id, assunto: rasc!.assunto, texto: rasc!.texto, registrar: true } });
    if (!r.enviado) window.location.href = `mailto:${encodeURIComponent(r.para || "")}?subject=${encodeURIComponent(r.assunto)}&body=${encodeURIComponent(r.texto)}`;
    setFeito(r.enviado
      ? `E-mail enviado para ${rasc!.fornecedor.nome} (${r.para}) com ${rasc!.item_ids.length} item(ns). Você está em cópia; a resposta chega para você.`
      : `Pedido para ${rasc!.fornecedor.nome} registrado em ${rasc!.item_ids.length} item(ns).`);
    setRasc(null); ev.recarregar();
  });

  return (
    <div>
      <Link href="/os" className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#00756D] hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> Fila de cotações</Link>
      <div className="mt-4">
        <Titulo
          sub={<>{d.itens.length} ite{d.itens.length === 1 ? "m" : "ns"} · {d.contas.map((c: J) => c.nome).join(" e ")}{d.prazo && <> · encerra <span className="font-semibold">{fmtData(d.prazo)}</span> ({textoPrazo(d.prazo)})</>}</>}
          acoes={linkCoupa(evento) && (eu.pode("cotacao.lancar")
            ? <Botao type="button" aria-expanded={vaiCotar} onClick={() => setVaiCotar((v) => !v)}>Abrir no Coupa<ExternalLink className="ml-1.5 inline h-4 w-4" aria-hidden /></Botao>
            : <a href={linkCoupa(evento)!} target="seven-coupa" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#00756D] hover:underline" title="Precisa estar logado no Coupa">Abrir no Coupa<ExternalLink className="h-4 w-4" aria-hidden /></a>)}
        >Evento {evento}</Titulo>
      </div>
      {d.proposta_obrigatoria && <div className="mb-3"><Aviso tom="alerta">Proposta obrigatória no Coupa: {d.proposta_obrigatoria === "Tecnica e Comercial" ? "técnica e comercial" : d.proposta_obrigatoria === "Tecnica" ? "técnica" : "comercial"}. Este evento vai para a pessoa definida em Administração.</Aviso></div>}
      {vaiCotar && <VaiCotar numero={evento} contas={d.contas.map((c: J) => c.nome).join(" ou ")} onFechar={() => setVaiCotar(false)} onFeito={ev.recarregar} />}

      <Cartao titulo="Itens do evento" semPadding>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead className={theadCls}><tr><th className={th}>Item</th><th className={th}>Quantidade</th><th className={th}>Situação</th><th className={th}>Fornecedores</th></tr></thead>
            <tbody>
              {d.itens.map((i: J) => (
                <tr key={i.id} className="border-b border-[#F0F2F5] last:border-0">
                  <td className={td}>
                    <Link href={`/os/item/${i.id}`} className="font-medium text-[#00756D] hover:underline">{i.nome}</Link>
                    {(i.fabricante || i.referencia) && <div className="mono text-[12px] text-[#667085]">{[i.fabricante, i.referencia].filter(Boolean).join(" / ")}</div>}
                  </td>
                  <td className={`${td} tabular-nums`}>{fmtNum(i.quantidade)} {(i.unidade || "").split("-")[0].toLowerCase()}{i.uf && <div className="text-[12px] text-[#667085]">{i.uf}</div>}</td>
                  <td className={td}>{i.expirado ? <Etiqueta tom="ruim">Expirada</Etiqueta> : i.andamento !== "a_cotar" ? <Etiqueta tom={tomAndamento(i.andamento)}>{ANDAMENTOS[i.andamento]}</Etiqueta> : <EtiquetaAba aba={i.aba} />}</td>
                  <td className={td}>{i.fornecedores ? `${i.fornecedores} vinculado${i.fornecedores > 1 ? "s" : ""}` : <span className="text-[#B54708]">nenhum</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cartao>

      <div className="mt-5">
        <Cartao titulo="Pedir cotação por fornecedor" sub="Um e-mail por fornecedor com os itens marcados. A data pedida é o dia útil anterior ao término do evento.">
          {feito && <div className="mb-3"><Aviso tom="bom">{feito}</Aviso></div>}
          {acao.erro && <div className="mb-3"><Aviso tom="ruim">{acao.erro}</Aviso></div>}
          {semFornecedor.length > 0 && (
            <div className="mb-3"><Aviso tom="alerta">{semFornecedor.length} item(ns) sem fornecedor vinculado: {semFornecedor.map((i: J) => i.nome).join(", ")}. Abra a ficha do item para buscar fornecedor na internet.</Aviso></div>
          )}
          {!fornecedores.length && <p className="text-[14px] text-[#667085]">Nenhum fornecedor ligado aos itens deste evento ainda.</p>}
          <div className="space-y-4">
            {fornecedores.map((f: J) => {
              const marc = escolhidos(f);
              const pedidos: Record<number, string> = Object.fromEntries((f.pedidos || []).map((p: J) => [p.item_id, p.em]));
              return (
                <div key={f.id} className="rounded-lg border border-[#EAECF0] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-[16px] font-bold">{f.nome}</span>
                      <div className="text-[13px] text-[#667085]">{[[f.cidade, f.uf].filter(Boolean).join(" · "), f.contato, f.email].filter(Boolean).join(" · ") || "sem contato cadastrado"}</div>
                    </div>
                    <span className="text-[13px] text-[#344054]">
                      {(f.atende || []).length ? `atende ${f.atende.length} de ${d.itens.length}` : "não vinculado a estes itens"}
                      {(f.sugerido || []).length > 0 && ` · atende a marca de ${f.sugerido.length}`}
                    </span>
                  </div>
                  <fieldset className="mt-3">
                    <legend className="sr-only">Itens no e-mail para {f.nome}</legend>
                    <div className="grid gap-1 md:grid-cols-2">
                      {d.itens.map((i: J) => (
                        <label key={i.id} className="flex items-start gap-2 text-[14px]">
                          <input type="checkbox" className="mt-1" disabled={!podeVincular} checked={marc.includes(i.id)} onChange={() => alternar(f, i.id)} />
                          <span>
                            {i.nome}
                            {(f.atende || []).includes(i.id) ? null : (f.sugerido || []).includes(i.id) ? <span className="ml-1 text-[12px] text-[#B54708]">(atende a marca)</span> : null}
                            {pedidos[i.id] && <span className="ml-1 text-[12px] text-[#667085]">· pedido em {fmtDataHora(pedidos[i.id])}</span>}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {podeVincular && (
                    <div className="mt-3">
                      <Botao disabled={acao.ocupado || !marc.length} onClick={() => preparar(f)}><Mail className="h-4 w-4" aria-hidden /> Preparar e-mail ({marc.length} {marc.length === 1 ? "item" : "itens"})</Botao>
                    </div>
                  )}
                  {rasc && rasc.fornecedor.id === f.id && (
                    <div className="mt-4 space-y-3 border-t border-[#F0F2F5] pt-4">
                      <p className="text-[13px] text-[#344054]">Itens: {rasc.item_ids.map((x: number) => nomeItem[x]).join("; ")}</p>
                      <SeletorContato contatos={rasc.contatos} valor={rasc.contato_id} ocupado={acao.ocupado} onTrocar={(cid) => preparar(rasc.fornecedor, cid, rasc.item_ids)} />
                      <Campo rotulo="Assunto"><input className={campoCls} value={rasc.assunto} onChange={(e) => setRasc({ ...rasc, assunto: e.target.value })} /></Campo>
                      <Campo rotulo="Mensagem" dica="O envio é bloqueado se o texto tiver qualquer valor em reais ou preço de compra registrado."><textarea rows={14} className={`${campoCls} mono text-[13px]`} value={rasc.texto} onChange={(e) => setRasc({ ...rasc, texto: e.target.value })} /></Campo>
                      {!rasc.para && <Aviso tom="alerta">{rasc.envio_direto ? "Este fornecedor não tem e-mail cadastrado. Cadastre o e-mail para enviar." : "Este fornecedor não tem e-mail cadastrado. O programa de e-mail vai abrir sem destinatário."}</Aviso>}
                      <div className="flex gap-2">
                        <Botao variante="primario" disabled={acao.ocupado || (rasc.envio_direto && !rasc.para)} onClick={registrar}>{rasc.envio_direto ? (acao.ocupado ? "Enviando..." : "Enviar e-mail") : "Registrar e abrir no meu e-mail"}</Botao>
                        <Botao onClick={() => setRasc(null)}>Cancelar</Botao>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {podeVincular && (
            <div className="mt-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" aria-hidden />
                <input aria-label="Incluir outro fornecedor" className={`${campoCls} pl-9`} placeholder="Incluir outro fornecedor cadastrado" value={buscaF} onChange={(e) => setBuscaF(e.target.value)} />
              </div>
              {buscaF.trim().length >= 2 && (
                <ul className="max-h-44 overflow-auto border border-t-0 border-[#C9D0D8]">
                  {(achados.dados?.fornecedores || []).filter((f: J) => !fornecedores.some((x) => x.id === f.id)).map((f: J) => (
                    <li key={f.id}><button className="w-full px-3 py-2 text-left text-[14px] hover:bg-[#F8F9FB]" onClick={() => { setExtras([...extras, { ...f, atende: [], sugerido: [], pedidos: [] }]); setMarcados({ ...marcados, [f.id]: [] }); setBuscaF(""); }}>{f.nome} <span className="text-[12px] text-[#667085]">{[f.cidade, f.uf].filter(Boolean).join(" · ")}</span></button></li>
                  ))}
                  {achados.dados && !achados.dados.fornecedores.length && <li className="px-3 py-2 text-[14px] text-[#667085]">Nenhum cadastro com esse nome. <Link href="/os/fornecedores" className="font-semibold text-[#00756D] hover:underline">Cadastrar fornecedor</Link></li>}
                </ul>
              )}
            </div>
          )}
        </Cartao>
      </div>
    </div>
  );
}
