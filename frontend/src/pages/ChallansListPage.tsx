import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

interface Challan {
  id: string;
  challanNumber: string;
  totalQuantity: number;
  status: string;
  createdAt: string;
  customer: { name: string };
}

export default function ChallansListPage() {
  const { hasRole } = useAuth();
  const canWrite = hasRole("ADMIN", "SALES");
  const [challans, setChallans] = useState<Challan[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/challans", { params: status ? { status } : {} });
      setChallans(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Sales Challans</h1>
          <div className="sub">Dispatch documents for confirmed and draft orders</div>
        </div>
        {canWrite && (
          <Link to="/challans/new" className="btn btn-primary">
            + New challan
          </Link>
        )}
      </div>

      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel">
        {loading ? (
          <div className="empty-state">Loading challans…</div>
        ) : challans.length === 0 ? (
          <div className="empty-state">No challans yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Challan #</th>
                <th>Customer</th>
                <th>Total qty</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {challans.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link className="link-inline mono" to={`/challans/${c.id}`}>
                      {c.challanNumber}
                    </Link>
                  </td>
                  <td>{c.customer.name}</td>
                  <td className="mono">{c.totalQuantity}</td>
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
