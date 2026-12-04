import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { B2BOrderEditDialog } from "./B2BOrderEditDialog";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const order = { id: "order-1", rep_account_id: "rep-1", client_id: "client-1", payment_term_id: "term-1", notes: "" };
const items = [{ product_id: "product-1", product_name: "Kepma F0 Pro", product_code: "F0-NM", unit_price: 860, quantity: 2 }];
const clients = [{ id: "client-1", rep_account_id: "rep-1", company_name: "Cliente de teste", address_state: "SP" }];
const terms = [{ id: "term-1", name: "30/60", active: true }];
const product = { id: "product-1", name: "Kepma F0 Pro", bling_code: "F0-NM", price_b2b: 1000, category: "F0 Pro", active: true };

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><B2BOrderEditDialog order={order} items={items} clients={clients} terms={terms} onClose={vi.fn()} /></QueryClientProvider>);
}

beforeEach(() => { rpc.mockReset(); });
afterEach(cleanup);

describe("B2B order editing catalogue regression", () => {
  it("loads wholesale products using the protected administrative RPC and saves edited quantities", async () => {
    rpc.mockResolvedValueOnce({ data: [product], error: null }).mockResolvedValueOnce({ data: null, error: null });
    open();
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeEnabled());
    expect(rpc).toHaveBeenCalledWith("admin_list_products");
    expect(screen.getByText("Kepma F0 Pro")).toBeInTheDocument();
    expect(screen.getByText(/F0-NM/).textContent).toContain("860,00");
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("admin_update_b2b_order", {
      _order_id: "order-1", _client_id: "client-1", _payment_term_id: "term-1", _notes: "", _items: [{ product_id: "product-1", quantity: 3 }],
    }));
  });

  it("keeps saved names, codes and prices visible before the catalogue resolves", async () => {
    rpc.mockImplementation(() => new Promise(() => {}));
    open();
    expect(await screen.findByText("Kepma F0 Pro")).toBeInTheDocument();
    expect(screen.getByText(/F0-NM/).textContent).toContain("860,00");
    expect(screen.getByText(/Total:/).textContent).toContain("1.720,00");
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
  });

  it("preserves snapshots on failure and prevents saving without a catalogue", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("catalogue denied") });
    open();
    await screen.findByRole("alert");
    expect(screen.getByText("Kepma F0 Pro")).toBeInTheDocument();
    expect(screen.getByText(/F0-NM/).textContent).toContain("860,00");
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
    fireEvent.submit(screen.getByRole("button", { name: "Salvar alterações" }).closest("form") as HTMLFormElement);
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
  });

  it("only offers active non-electronic products with wholesale prices", async () => {
    rpc.mockResolvedValue({ data: [product,
      { ...product, id: "new", name: "Kepma B1", category: "B1" },
      { ...product, id: "inactive", active: false },
      { ...product, id: "electronics", category: " Eletrônica " },
      { ...product, id: "no-price", price_b2b: null },
    ], error: null });
    open();
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeEnabled());
    const select = screen.getByRole("combobox", { name: "Adicionar produto" }) as HTMLSelectElement;
    expect(Array.from(select.options).map((option) => option.value)).toEqual(["", "new"]);
  });
});