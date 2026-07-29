import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const canWrite = hasRole("ADMIN", "SALES");
  const [customer, setCustomer] = useState<any>(null);
  const [error, setError] = useState("");
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const res = await api.get(`/customers/${id}`);
      setCustomer(res.data);
      setForm(res.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await api.post(`/customers/${id}/notes`, { note: noteText });
      setNoteText("");
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/customers/${id}`, {
        name: form.name,
        mobile: form.mobile,
        email: form.email || null,
        businessName: form.businessName || null,
        gstNumber: form.gstNumber || null,
        customerType: form.customerType,
        address: form.address || null,
        status: form.status,
      });
      setEditing(false);
      load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (error) return <div className="error-banner">{error}</div>;
  if (!customer) return <div className="empty-state">Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{customer.name}</h1>
          <div className="sub">{customer.businessName || "No business name on file"}</div>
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
                <label>Mobile</label>
                <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
              </div>
              <div className="field">
                <label>Email</label>
                <input value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="field">
                <label>Business name</label>
                <input
                  value={form.businessName || ""}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Customer type</label>
                <select
                  value={form.customerType}
                  onChange={(e) => setForm({ ...form, customerType: e.target.value })}
                >
                  <option value="RETAIL">Retail</option>
                  <option value="WHOLESALE">Wholesale</option>
                  <option value="DISTRIBUTOR">Distributor</option>
                </select>
              </div>
              <div className="field">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="LEAD">Lead</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label>Address</label>
              <textarea
                rows={2}
                value={form.address || ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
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
          <div className="manifest-row"><span>Mobile</span><span className="mono">{customer.mobile}</span></div>
          <div className="manifest-row"><span>Email</span><span>{customer.email || "—"}</span></div>
          <div className="manifest-row"><span>GST number</span><span className="mono">{customer.gstNumber || "—"}</span></div>
          <div className="manifest-row"><span>Type</span><span>{customer.customerType}</span></div>
          <div className="manifest-row"><span>Status</span><StatusPill status={customer.status} /></div>
          <div className="manifest-row"><span>Address</span><span>{customer.address || "—"}</span></div>
        </div>
      )}

      <h2 style={{ fontSize: 15, marginBottom: 10 }}>Follow-up notes</h2>
      <div className="panel" style={{ padding: 16, marginBottom: 20 }}>
        {canWrite && (
          <form onSubmit={handleAddNote} style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              placeholder="Add a follow-up note…"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />
            <button className="btn btn-primary" disabled={savingNote}>
              {savingNote ? "Adding…" : "Add"}
            </button>
          </form>
        )}
        {customer.notes.length === 0 ? (
          <div style={{ color: "var(--text-muted)", fontSize: 13 }}>No notes yet.</div>
        ) : (
          customer.notes.map((n: any) => (
            <div key={n.id} className="manifest-row">
              <span>{n.note}</span>
              <span className="mono" style={{ color: "var(--text-dim)" }}>
                {new Date(n.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))
        )}
      </div>

      <h2 style={{ fontSize: 15, marginBottom: 10 }}>Sales challans</h2>
      <div className="panel">
        {customer.challans.length === 0 ? (
          <div className="empty-state">No challans for this customer yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Challan #</th>
                <th>Total qty</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {customer.challans.map((c: any) => (
                <tr key={c.id}>
                  <td>
                    <Link className="link-inline mono" to={`/challans/${c.id}`}>
                      {c.challanNumber}
                    </Link>
                  </td>
                  <td>{c.totalQuantity}</td>
                  <td><StatusPill status={c.status} /></td>
                  <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
