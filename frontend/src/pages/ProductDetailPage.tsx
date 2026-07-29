import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function ProductDetailPage() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const canWrite = hasRole("ADMIN", "WAREHOUSE");
  const [product, setProduct] = useState<any>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [movementQty, setMovementQty] = useState("");
  const [movementType, setMovementType] = useState<"IN" | "OUT">("IN");
  const [movementReason, setMovementReason] = useState("");
  const [movementSaving, setMovementSaving] = useState(false);
  const [movementError, setMovementError] = useState("");

  async function load() {
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data);
      setForm(res.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/products/${id}`, {
        name: form.name,
        sku: form.sku,
        category: form.category || null,
        unitPrice: Number(form.unitPrice),
        minStockAlertQty: Number(form.minStockAlertQty),
        location: form.location || null,
      });
      setEditing(false);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleMovement(e: FormEvent) {
    e.preventDefault();
    setMovementSaving(true);
    setMovementError("");
    try {
      await api.post(`/products/${id}/stock-movements`, {
        quantity: Number(movementQty),
        movementType,
        reason: movementReason || null,
      });
      setMovementQty("");
      setMovementReason("");
      load();
    } catch (err) {
      setMovementError(apiErrorMessage(err));
    } finally {
      setMovementSaving(false);
    }
  }

  if (error) return <div className="error-banner">{error}</div>;
  if (!product) return <div className="empty-state">Loading…</div>;

  const low = product.currentStock <= product.minStockAlertQty;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{product.name}</h1>
          <div className="sub mono">{product.sku}</div>
        </div>
        {canWrite && !editing && (
          <button className="btn" onClick={() => setEditing(true)}>
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
          <form onSubmit={handleSave}>
            <div className="form-grid">
              <div className="field">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label>SKU / code</label>
                <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              </div>
              <div className="field">
                <label>Category</label>
                <input
                  value={form.category || ""}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Unit price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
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
              <div className="field">
                <label>Warehouse location</label>
                <input
                  value={form.location || ""}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
            </div>
            <div className="toolbar" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
          <div className="manifest-row"><span>Category</span><span>{product.category || "—"}</span></div>
          <div className="manifest-row"><span>Unit price</span><span className="mono">₹{Number(product.unitPrice).toFixed(2)}</span></div>
          <div className="manifest-row">
            <span>Current stock</span>
            <span className={low ? "stock-low" : "mono"}>{product.currentStock}{low && " ⚠ below minimum"}</span>
          </div>
          <div className="manifest-row"><span>Min stock alert qty</span><span className="mono">{product.minStockAlertQty}</span></div>
          <div className="manifest-row"><span>Location</span><span>{product.location || "—"}</span></div>
        </div>
      )}

      {canWrite && (
        <>
          <h2 style={{ fontSize: 15, marginBottom: 10 }}>Record stock movement</h2>
          <div className="panel" style={{ padding: 16, marginBottom: 20 }}>
            {movementError && <div className="error-banner">{movementError}</div>}
            <form onSubmit={handleMovement} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <div className="field" style={{ marginBottom: 0, width: 100 }}>
                <label>Type</label>
                <select value={movementType} onChange={(e) => setMovementType(e.target.value as "IN" | "OUT")}>
                  <option value="IN">IN</option>
                  <option value="OUT">OUT</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0, width: 100 }}>
                <label>Quantity</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={movementQty}
                  onChange={(e) => setMovementQty(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: 0, flex: 1 }}>
                <label>Reason</label>
                <input
                  placeholder="e.g. purchase order receipt, stock count adjustment"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                />
              </div>
              <button className="btn btn-primary" disabled={movementSaving}>
                {movementSaving ? "Recording…" : "Record"}
              </button>
            </form>
          </div>
        </>
      )}

      <h2 style={{ fontSize: 15, marginBottom: 10 }}>Movement log</h2>
      <div className="panel">
        {product.stockMovements.length === 0 ? (
          <div className="empty-state">No stock movements recorded yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Qty</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {product.stockMovements.map((m: any) => (
                <tr key={m.id}>
                  <td>{new Date(m.createdAt).toLocaleString()}</td>
                  <td>
                    <span className={`pill pill-${m.movementType === "IN" ? "confirmed" : "cancelled"}`}>
                      {m.movementType}
                    </span>
                  </td>
                  <td className="mono">{m.quantity}</td>
                  <td>{m.reason || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
