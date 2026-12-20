"use client";
 
import { useState } from "react";
import { Aviso, Botao, Campo, Cartao, Etiqueta, Estado, Titulo, api, campoCls, fmtNum, td, th, useAcao, useApi, useEu, type J } from "../_lib";

const VAZIO = { nome: "", cidade: "", uf: "", contato: "", telefone: "", email: "", observacao: "", marcas: "" };

function Vendedores({ fid, contatos, pode, aoMudar }: { fid: number; contatos: J[]; pode: boolean; aoMudar: () => void }) {
  const acao = useAcao();
  const [novo, setNovo] = useState({ nome: "", email: "", telefone: "", cargo: "" });
  const adicionar = () => acao.rodar(async () => { await api(`/os/fornecedores/${fid}/contatos`, { metodo: "POST", corpo: novo }); setNovo({ nome: "", email: "", telefone: "", cargo: "" }); aoMudar(); });
  const mudar = (cid: number, corpo: J) => acao.rodar(async () => { await api(`/os/contatos/${cid}`, { metodo: "PATCH", corpo }); aoMudar(); });
  return (
    <div className="mt-4 border-t border-[#F0F2F5] pt-3 text-[14px]">
      <p className="font-semibold">Vendedores ({contatos.length})</p>
      <p className="text-[12px] text-[#667085]">O pedido de cotação sai para o principal, ou para o vendedor escolhido na hora de enviar.</p>
      <ul className="mt-2 divide-y divide-[#F0F2F5]">
        {contatos.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div>
              <span className="font-medium">{c.nome || "Sem nome"}</span>{c.cargo && <span className="text-[#667085]"> · {c.cargo}</span>}{c.principal && <> <Etiqueta tom="bom">principal</Etiqueta></>}
              <div className="text-[12px] text-[#667085]">{[c.email, c.telefone].filter(Boolean).join(" · ") || "sem contato"}</div>
            </div>
            {pode && (
              <span className="flex gap-1">
                {!c.principal && <Botao variante="texto" disabled={acao.ocupado} onClick={() => mudar(c.id, { principal: true })}>Tornar principal</Botao>}
                <Botao variante="texto" disabled={acao.ocupado} onClick={() => mudar(c.id, { ativo: false })}>Remover</Botao>
              </span>
            )}
          </li>
        ))}
        {!contatos.length && <li className="py-2 text-[#667085]">Nenhum vendedor cadastrado.</li>}
      </ul>
      {pode && (
        <form onSubmit={(e) => { e.preventDefault(); adicionar(); }} className="mt-2 grid gap-2 md:grid-cols-5">
          <input aria-label="Nome do vendedor" className={campoCls} placeholder="Nome do vendedor" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
          <input aria-label="E-mail do vendedor" type="email" className={campoCls} placeholder="E-mail" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} />
          <input aria-label="Telefone do vendedor" className={campoCls} placeholder="Telefone" value={novo.telefone} onChange={(e) => setNovo({ ...novo, telefone: e.target.value })} />
          <input aria-label="Cargo" className={campoCls} placeholder="Cargo (opcional)" value={novo.cargo} onChange={(e) => setNovo({ ...novo, cargo: e.target.value })} />
          <Botao type="submit" disabled={acao.ocupado || !(novo.nome || novo.email || novo.telefone)}>Adicionar vendedor</Botao>
        </form>
      )}
      {acao.erro && <div className="mt-2"><Aviso tom="ruim">{acao.erro}</Aviso></div>}
    </div>
  );
}

export default function Fornecedores() {
  const eu = useEu();
  const pode = eu.pode("fornecedor.vincular");
  const [f, setF] = useState({ busca: "", marca: "", inativos: false, com_contato: false, ordem: "nome", desc: false });
  // clicar no cabecalho ordena; clicar de novo inverte
  const ordenar = (ordem: string, descPadrao = false) => setF({ ...f, ordem, desc: f.ordem === ordem ? !f.desc : descPadrao });
  const Cab = ({ ordem, rotulo, descPadrao = false }: { ordem: string; rotulo: string; descPadrao?: boolean }) => (
    <th className={th} aria-sort={f.ordem === ordem ? (f.desc ? "descending" : "ascending") : "none"}>
      <button type="button" title={f.ordem === ordem ? (f.desc ? "Do maior para o menor (clique para inverter)" : "Do menor para o maior (clique para inverter)") : `Ordenar por ${rotulo.toLowerCase()}`}
        className={`hover:text-[#00756D] ${f.ordem === ordem ? "text-[#00756D] underline underline-offset-4" : ""}`} onClick={() => ordenar(ordem, descPadrao)}>
        {rotulo}{f.ordem === ordem ? (ordem === "nome" ? (f.desc ? " (Z a A)" : " (A a Z)") : (f.desc ? " (maior primeiro)" : " (menor primeiro)")) : ""}
      </button>
    </th>
  );
  const [busca, setBusca] = useState("");
  const { dados, erro, carregando, recarregar } = useApi<J>("/os/fornecedores", f);
  const [form, setForm] = useState<J | null>(null);
  const [juntar, setJuntar] = useState<number | null>(null);
  const acao = useAcao();
  const detalhe = useApi<J>(form?.id ? `/os/fornecedores/${form.id}` : null);

  const salvar = () =>
    acao.rodar(async () => {
      const corpo = { ...form, uf: form!.uf || null, marcas: String(form!.marcas || "").split(",").map((m) => m.trim()).filter(Boolean) };
      delete (corpo as J).id;
      if (form!.id) await api(`/os/fornecedores/${form!.id}`, { metodo: "PATCH", corpo });
      else await api("/os/fornecedores", { metodo: "POST", corpo });
      setForm(null); recarregar();
    });

  return (
    <>
      <Titulo sub="Cadastro único. Fabricante é marca; fornecedor é quem vende." acoes={pode && <Botao variante="primario" onClick={() => { acao.limpar(); setForm({ ...VAZIO }); }}>Novo fornecedor</Botao>}>Fornecedores</Titulo>
      <form onSubmit={(e) => { e.preventDefault(); setF({ ...f, busca }); }} className="mb-3 flex flex-wrap gap-2">
        <input aria-label="Buscar" className={`${campoCls} max-w-sm`} placeholder="Nome, variação do nome ou cidade" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select aria-label="Marca" className={`${campoCls} max-w-xs`} value={f.marca} onChange={(e) => setF({ ...f, marca: e.target.value })}>
          <option value="">Todas as marcas</option>
          {(dados?.marcas || []).map((m: string) => <option key={m}>{m}</option>)}
        </select>
        <label className="flex items-center gap-2 text-[14px] text-[#344054]"><input type="checkbox" checked={f.com_contato} onChange={(e) => setF({ ...f, com_contato: e.target.checked })} /> Só com contato</label>
        <label className="flex items-center gap-2 text-[14px] text-[#344054]"><input type="checkbox" checked={f.inativos} onChange={(e) => setF({ ...f, inativos: e.target.checked })} /> Mostrar inativos</label>
        <Botao type="submit">Buscar</Botao>
      </form>
      {acao.erro && !form && <div className="mb-3"><Aviso tom="ruim">{acao.erro}</Aviso></div>}

      {form && (
        <Cartao titulo={form.id ? `Editar ${form.nome}` : "Novo fornecedor"} className="mb-4">
          <form onSubmit={(e) => { e.preventDefault(); salvar(); }} className="grid gap-2 md:grid-cols-4">
            <div className="md:col-span-2"><Campo rotulo="Nome"><input required autoFocus className={campoCls} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></Campo></div>
            <Campo rotulo="Cidade"><input className={campoCls} value={form.cidade || ""} onChange={(e) => setForm({ ...form, cidade: e.target.value })} /></Campo>
            <Campo rotulo="UF"><input maxLength={2} className={campoCls} value={form.uf || ""} onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })} /></Campo>
            {!form.id && <Campo rotulo="Vendedor principal"><input className={campoCls} value={form.contato || ""} onChange={(e) => setForm({ ...form, contato: e.target.value })} /></Campo>}
            <Campo rotulo="Telefone"><input className={campoCls} value={form.telefone || ""} onChange={(e) => setForm({ ...form, telefone: e.target.value })} /></Campo>
            <div className="md:col-span-2"><Campo rotulo="E-mail"><input type="email" className={campoCls} value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Campo></div>
            <div className="md:col-span-2"><Campo rotulo="Marcas que atende" dica="Separe por vírgula. Vira sugestão nos produtos dessas marcas."><input className={campoCls} value={form.marcas || ""} onChange={(e) => setForm({ ...form, marcas: e.target.value })} placeholder="SKF, NSK" /></Campo></div>
            <div className="md:col-span-2"><Campo rotulo="Observação"><input className={campoCls} value={form.observacao || ""} onChange={(e) => setForm({ ...form, observacao: e.target.value })} /></Campo></div>
            {form.id && <label className="flex items-center gap-2 text-[14px] md:col-span-4"><input type="checkbox" checked={form.ativo !== false} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} /> Ativo</label>}
            {acao.erro && <div className="md:col-span-4"><Aviso tom="ruim">{acao.erro}</Aviso></div>}
            <div className="flex gap-2 md:col-span-4"><Botao type="submit" variante="primario" disabled={acao.ocupado}>Salvar</Botao><Botao type="button" onClick={() => setForm(null)}>Cancelar</Botao></div>
          </form>
          {form.id && detalhe.dados && <Vendedores fid={form.id} contatos={detalhe.dados.contatos || []} pode={pode} aoMudar={() => { detalhe.recarregar(); recarregar(); }} />}
          {form.id && detalhe.dados && (
            <div className="mt-4 border-t border-[#F0F2F5] pt-3 text-[14px]">
              {detalhe.dados.outros_nomes.length > 0 && <p className="text-[#667085]">Outras escritas do nome: {detalhe.dados.outros_nomes.join(", ")}</p>}
              <p className="mt-1 font-semibold">Produtos vinculados ({detalhe.dados.produtos.length})</p>
              <ul className="mt-1 max-h-48 overflow-auto text-[#344054]">{detalhe.dados.produtos.map((p: J) => <li key={p.id}>{p.nome} <span className="text-[12px] text-[#667085]">{[p.fabricante, p.referencia].filter(Boolean).join(" · ")}</span></li>)}</ul>
            </div>
          )}
        </Cartao>
      )}

      {juntar !== null && <div className="mb-3"><Aviso tom="alerta">Escolha na lista o cadastro que deve <strong>ficar</strong>. O outro some e o nome dele vira uma variação. <button className="font-medium underline" onClick={() => setJuntar(null)}>Cancelar</button></Aviso></div>}

      <div className="overflow-x-auto rounded-xl border border-[#EAECF0] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_1px_3px_rgba(16,24,40,0.05)]">
        <Estado erro={erro} carregando={carregando && !dados} vazio={dados && !dados.fornecedores.length && "Nenhum fornecedor cadastrado com esse filtro. A base da Seven ainda não foi importada; cadastre aqui ou pela ficha do item."}>
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-[#EAECF0] bg-[#F8F9FB]"><tr><Cab ordem="nome" rotulo="Fornecedor" /><Cab ordem="contatos" rotulo="Contato" descPadrao /><th className={th}>Marcas</th><Cab ordem="produtos" rotulo="Produtos" descPadrao /><Cab ordem="ganhas" rotulo="Taxa de vitória" descPadrao /><th className={th}></th></tr></thead>
            <tbody>
              {dados?.fornecedores.map((x: J) => (
                <tr key={x.id} className="border-b border-[#F0F2F5] last:border-0">
                  <td className={td}><span className="font-medium">{x.nome}</span>{!x.ativo && <> <Etiqueta>inativo</Etiqueta></>}<div className="text-[12px] text-[#667085]">{[x.cidade, x.uf].filter(Boolean).join("/")}</div></td>
                  <td className={td}><div>{x.vendedor_nome || x.contato}</div><div className="text-[12px] text-[#667085]">{[x.vendedor_telefone || x.telefone, x.vendedor_email || x.email].filter(Boolean).join(" · ")}</div>{x.contatos > 1 && <div className="text-[12px] text-[#98A2B3]">+{x.contatos - 1} vendedor(es)</div>}</td>
                  <td className={td}><div className="flex flex-wrap gap-1">{x.marcas.map((m: string) => <Etiqueta key={m} tom="contorno" mono>{m}</Etiqueta>)}</div></td>
                  <td className={`${td} tabular-nums`}>{fmtNum(x.produtos)}</td>
                  <td className={`${td} tabular-nums`}>{x.com_resultado ? `${Math.round((100 * x.ganhas) / x.com_resultado)}% (${x.ganhas} de ${x.com_resultado})` : <span className="text-[#98A2B3]">sem resultado</span>}</td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    {pode && (juntar === null ? (
                      <>
                        <Botao variante="texto" onClick={() => { acao.limpar(); setForm({ ...x, marcas: x.marcas.join(", ") }); }}>Editar</Botao>
                        <Botao variante="texto" onClick={() => setJuntar(x.id)}>Juntar com outro</Botao>
                      </>
                    ) : juntar === x.id ? <Etiqueta tom="alerta">será juntado</Etiqueta> : (
                      <Botao disabled={acao.ocupado} onClick={() => acao.rodar(async () => { await api("/os/fornecedores/juntar", { metodo: "POST", corpo: { manter_id: x.id, juntar_id: juntar } }); setJuntar(null); recarregar(); })}>Manter este</Botao>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Estado>
      </div>
    </>
  );
}
