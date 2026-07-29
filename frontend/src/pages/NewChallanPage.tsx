import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";

interface LineItem {
  productId: string;
  quantity: string;
}

export default function NewChallanPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ productId: "", quantity: "1" }]);
  const [status, setStatus] = useState<"DRAFT" | "CONFIRMED">("DRAFT");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/customers", { params: { limit: 100 } }).then((res) => setCustomers(res.data.data));
    api.get("/products", { params: { limit: 200 } }).then((res) => setProducts(res.data.data));
  }, []);

  function updateItem(index: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }

  function addItem() {
    setItems((prev) => [...prev, { productId: "", quantity: "1" }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function stockFor(productId: string) {
    return products.find((p) => p.id === productId)?.currentStock;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!customerId) {
      setError("Select a customer first.");
      return;
    }
    const validItems = items.filter((i) => i.productId && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      setError("Add at least one product line with a quantity.");
      return;
    }
    setSaving(true);
    try {
      const res = await api.post("/challans", {
        customerId,
        status,
        items: validItems.map((i) => ({ productId: i.productId, quantity: Number(i.quantity) })),
      });
      navigate(`/challans/${res.data.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>New sales challan</h1>
          <div className="sub">Select a customer, add products, and choose draft or confirmed</div>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel" style={{ padding: 20 }}>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Customer</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              <option value="">Select a customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.businessName ? `— ${c.businessName}` : ""}
                </option>
              ))}
            </select>
          </div>

          <label style={{ marginTop: 6 }}>Products</label>
          {items.map((item, idx) => {
            const stock = stockFor(item.productId);
            const insufficient =
              item.productId && stock !== undefined && Number(item.quantity) > stock && status === "CONFIRMED";
            return (
              <div key={idx} className="item-row">
                <div className="field" style={{ marginBottom: 0 }}>
                  <select
                    value={item.productId}
                    onChange={(e) => updateItem(idx, { productId: e.target.value })}
                  >
                    <option value="">Select product…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku}) — stock: {p.currentStock}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, { quantity: e.target.value })}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => removeItem(idx)}
                  disabled={items.length === 1}
                >
                  Remove
                </button>
                {insufficient && (
                  <div style={{ gridColumn: "1 / -1", color: "var(--red)", fontSize: 12 }}>
                    Only {stock} in stock — confirming this challan will fail unless stock is topped up.
                  </div>
                )}
              </div>
            );
          })}
          <button type="button" className="btn" onClick={addItem} style={{ marginBottom: 20 }}>
            + Add product line
          </button>

          <div className="field" style={{ maxWidth: 220 }}>
            <label>Save as</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as "DRAFT" | "CONFIRMED")}>
              <option value="DRAFT">Draft</option>
              <option value="CONFIRMED">Confirmed (reduces stock now)</option>
            </select>
          </div>

          <div className="toolbar" style={{ justifyContent: "flex-end", marginTop: 10 }}>
            <button type="button" className="btn" onClick={() => navigate("/challans")}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Creating…" : "Create challan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
