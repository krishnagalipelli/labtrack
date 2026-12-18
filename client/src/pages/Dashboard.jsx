import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

// Home page: how many orders are in each stage, plus the 5 newest orders.
export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState(null);

  // useEffect with [] runs once, after the page first appears.
  useEffect(() => {
    async function load() {
      try {
        const [s, orders] = await Promise.all([api.getStats(), api.getOrders()]);
        setStats(s);
        setRecent(orders.slice(0, 5));
      } catch (err) {
        setError(err);
      }
    }
    load();
  }, []);

  return (
    <>
      <h1>Dashboard</h1>
      <ErrorMessage error={error} />

      {stats && (
        <div className="stats">
          <div className="stat">
            <div className="num">{stats.total}</div>
            <div className="label">Total orders</div>
          </div>
          {Object.entries(stats.byStatus).map(([status, count]) => (
            <Link key={status} to={`/orders?status=${encodeURIComponent(status)}`} className="stat stat-link">
              <div className="num">{count}</div>
              <div className="label">{status}</div>
            </Link>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Recent orders</h2>
        {recent.length === 0 ? (
          <p className="muted">No orders yet. Add a patient, then create an order.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Patient</th><th>Tests</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o._id}>
                  <td>{o.patient?.name}</td>
                  <td>{o.tests.join(', ')}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><Link to={`/orders/${o._id}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
