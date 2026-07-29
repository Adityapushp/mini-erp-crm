import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

export default function ChallanDetailPage() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const canWrite = hasRole("ADMIN", "SALES");
  const [challan, setChallan] = useState<any>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updating, setUpdating] = useState(false);

  async function load() {
    try {
      const res = await api.get(`/challans/${id}`);
      setChallan(res.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateStatus(newStatus: string) {
    setActionError("");
    setUpdating(true);
    try {
      await api.patch(`/challans/${id}/status`, { status: newStatus });
      load();
    } catch (err) {
      setActionError(apiErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  }

  if (error) return <div className="error-banner">{error}</div>;
  if (!challan) return <div className="empty-state">Loading…</div>;

  const total = challan.items.reduce(
    (sum: number, it: any) => sum + it.quantity * Number(it.unitPriceSnapshot),
    0
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Challan {challan.challanNumber}</h1>
          <div className="sub">
            For{" "}
            <Link className="link-inline" to={`/customers/${challan.customer.id}`}>
              {challan.customer.name}
            </Link>
          </div>
        </div>
        {canWrite && challan.status !== "CANCELLED" && (
          <div className="toolbar" style={{ marginBottom: 0 }}>
            {challan.status === "DRAFT" && (
              <button className="btn btn-primary" disabled={updating} onClick={() => updateStatus("CONFIRMED")}>
                Confirm challan
              </button>
            )}
            <button className="btn btn-danger" disabled={updating} onClick={() => updateStatus("CANCELLED")}>
              Cancel challan
            </button>
          </div>
        )}
      </div>

      {actionError && <div className="error-banner">{actionError}</div>}

      <div className="manifest">
        <div className="manifest-header">
          <div>
            <div className="manifest-number">{challan.challanNumber}</div>
            <div className="manifest-meta">
              Created {new Date(challan.createdAt).toLocaleString()}
              {challan.createdBy && ` by ${challan.createdBy.name}`}
            </div>
          </div>
          <StatusPill status={challan.status} />
        </div>

        {challan.items.map((item: any) => (
          <div key={item.id} className="manifest-row">
            <span>
              {item.productNameSnapshot}{" "}
              <span style={{ color: "var(--text-dim)" }}>({item.productSkuSnapshot})</span> × {item.quantity}
            </span>
            <span>₹{(item.quantity * Number(item.unitPriceSnapshot)).toFixed(2)}</span>
          </div>
        ))}

        <div className="manifest-total">
          <span>Total ({challan.totalQuantity} units)</span>
          <span>₹{total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
