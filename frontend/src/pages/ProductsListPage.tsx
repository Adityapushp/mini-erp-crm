import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string | null;
  unitPrice: string;
  currentStock: number;
  minStockAlertQty: number;
  location: string | null;
}

const emptyForm = {
  name: "",
  sku: "",
  category: "",
  unitPrice: "",
  currentStock: "0",
  minStockAlertQty: "0",
  location: "",
};

export default function ProductsListPage() {
  const { hasRole } = useAuth();
  const canWrite = hasRole("ADMIN", "WAREHOUSE");
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/products", { params: { search, lowStock: lowStockOnly } });
      setProducts(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, lowStockOnly]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await api.post("/products", {
        ...form,
        category: form.category || null,
        location: form.location || null,
        unitPrice: Number(form.unitPrice),
        currentStock: Number(form.currentStock),
        minStockAlertQty: Number(form.minStockAlertQty),
      });
      setShowModal(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Products &amp; Stock</h1>
          <div className="sub">Inventory levels across all warehouse locations</div>
        </div>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add product
          </button>
        )}
      </div>

      <div className="toolbar">
        <input
          type="text"
          placeholder="Search name, SKU, or category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320 }}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 0 }}>
          <input
            type="checkbox"
            style={{ width: "auto" }}
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          Low stock only
        </label>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel">
        {loading ? (
          <div className="empty-state">Loading products…</div>
        ) : products.length === 0 ? (
          <div className="empty-state">No products match this search yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Unit price</th>
                <th>Stock</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const low = p.currentStock <= p.minStockAlertQty;
                return (
                  <tr key={p.id}>
                    <td>
                      <Link className="link-inline" to={`/products/${p.id}`}>
                        {p.name}
                      </Link>
                    </td>
                    <td className="mono">{p.sku}</td>
                    <td>{p.category || "—"}</td>
                    <td className="mono">₹{Number(p.unitPrice).toFixed(2)}</td>
                    <td className={low ? "stock-low" : ""}>
                      {p.currentStock}
                      {low && " ⚠"}
                    </td>
                    <td>{p.location || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="panel modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add product</h2>
            {formError && <div className="error-banner">{formError}</div>}
            <form onSubmit={handleCreate}>
              <div className="form-grid">
                <div className="field">
                  <label>Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>SKU / code</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Category</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Unit price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.unitPrice}
                    onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Opening stock</label>
                  <input
                    type="number"
                    value={form.currentStock}
                    onChange={(e) => setForm({ ...form, currentStock: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Min stock alert qty</label>
                  <input
                    type="number"
                    value={form.minStockAlertQty}
                    onChange={(e) => setForm({ ...form, minStockAlertQty: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Warehouse location</label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
              <div className="toolbar" style={{ justifyContent: "flex-end", marginTop: 4 }}>
                <button type="button" className="btn" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving…" : "Save product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
