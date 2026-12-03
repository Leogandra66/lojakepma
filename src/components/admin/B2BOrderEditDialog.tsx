import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

type Order = { id: string; rep_account_id: string; client_id: string; payment_term_id: string; notes: string | null };
type Item = { product_id: string | null; quantity: number };
type Client = { id: string; rep_account_id: string; company_name: string; address_state: string | null };
type Term = { id: string; name: string; active: boolean };

const money = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

export function B2BOrderEditDialog({ order, items, clients, terms, onClose }: { order: Order | null; items: Item[]; clients: Client[]; terms: Term[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [clientId, setClientId] = useState("");
  const [termId, setTermId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Record<string, number>>({});
  const [addId, setAddId] = useState("");

  useEffect(() => {
    if (!order) return;
    setClientId(order.client_id); setTermId(order.payment_term_id); setNotes(order.notes || ""); setAddId("");
    const next: Record<string, number> = {};
    items.forEach((i) => { if (i.product_id) next[i.product_id] = (next[i.product_id] || 0) + i.quantity; });
    setLines(next);
  }, [order, items]);

  const { data: products = [] } = useQuery({
    queryKey: ["admin-b2b-edit-products"], enabled: !!order,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, bling_code, price_b2b, category, active").eq("active", true).not("price_b2b", "is", null).order("name");
      if (error) throw error;
      return data.filter((p) => (p.category || "").trim().toLowerCase() !== "eletrônica");
    },
  });

  const repClients = clients.filter((c) => order && c.rep_account_id === order.rep_account_id);
  const state = (clients.find((c) => c.id === clientId)?.address_state || "").trim().toUpperCase();
  const rate = state && state !== "MG" ? 0.14 : 0;
  const total = useMemo(() => Object.entries(lines).reduce((sum, [id, q]) => { const p = products.find((x) => x.id === id); return sum + (p ? Math.round(Number(p.price_b2b) * (1 - rate) * 100) / 100 * q : 0); }, 0), [lines, products, rate]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = Object.entries(lines).filter(([, q]) => q > 0).map(([product_id, quantity]) => ({ product_id, quantity }));
      if (!order || payload.length === 0) throw new Error("O pedido precisa ter ao menos um produto.");
      const { error } = await supabase.rpc("admin_update_b2b_order", { _order_id: order.id, _client_id: clientId, _payment_term_id: termId, _notes: notes.trim(), _items: payload as Json });
      if (error) throw error;
    },
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["admin-b2b-orders"] }); void queryClient.invalidateQueries({ queryKey: ["admin-b2b-items"] }); toast.success("Pedido atualizado."); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const select = "h-10 w-full rounded-md border bg-background px-3 text-sm";
  return <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>Editar pedido #{order?.id.slice(0, 8).toUpperCase()}</DialogTitle></DialogHeader>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="edit-client">Cliente</Label><select id="edit-client" className={select} value={clientId} onChange={(e) => setClientId(e.target.value)}>{repClients.map((c) => <option key={c.id} value={c.id}>{c.company_name} {c.address_state ? `(${c.address_state})` : ""}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="edit-term">Condição de pagamento</Label><select id="edit-term" className={select} value={termId} onChange={(e) => setTermId(e.target.value)}>{terms.filter((t) => t.active || t.id === termId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
      </div>
      <div className="space-y-2"><Label>Itens {rate > 0 && <span className="font-normal text-muted-foreground">(desconto de 14% fora de MG)</span>}</Label>
        <div className="divide-y rounded-md border">{Object.entries(lines).map(([id, q]) => { const p = products.find((x) => x.id === id); const unit = p ? Math.round(Number(p.price_b2b) * (1 - rate) * 100) / 100 : 0; return <div key={id} className="flex items-center gap-3 p-3 text-sm"><div className="min-w-0 flex-1"><p className="truncate">{p?.name || "Produto indisponível"}</p><p className="text-xs text-muted-foreground">{p?.bling_code || "s/c"} · {money(unit)}</p></div><Input aria-label="Quantidade" type="number" min={1} className="w-20" value={q} onChange={(e) => setLines({ ...lines, [id]: Math.max(0, Number(e.target.value) || 0) })} /><Button type="button" variant="ghost" size="icon" aria-label="Remover item" onClick={() => { const n = { ...lines }; delete n[id]; setLines(n); }}><Trash2 className="h-4 w-4" /></Button></div>; })}</div>
        <div className="flex gap-2"><select aria-label="Adicionar produto" className={select} value={addId} onChange={(e) => setAddId(e.target.value)}><option value="">Adicionar produto…</option>{products.filter((p) => !(p.id in lines)).map((p) => <option key={p.id} value={p.id}>{p.name} {p.bling_code ? `(${p.bling_code})` : ""}</option>)}</select><Button type="button" variant="outline" disabled={!addId} onClick={() => { setLines({ ...lines, [addId]: 1 }); setAddId(""); }}><Plus className="h-4 w-4" /> Incluir</Button></div>
      </div>
      <div className="space-y-2"><Label htmlFor="edit-notes">Observações</Label><Textarea id="edit-notes" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
      <div className="flex items-center justify-between gap-2"><p className="font-semibold">Total: {money(total)}</p><div className="flex gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Salvar alterações</Button></div></div>
    </form></DialogContent></Dialog>;
}
