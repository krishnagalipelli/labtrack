import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

// Create an order (left) and see / filter / advance orders (right).
export default function Orders() {
  const [catalog, setCatalog] = useState({ tests: {}, statuses: [] });
  const [patients, setPatients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [selectedTests, setSelectedTests] = useState([]);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  // The status filter lives in the URL (?status=Processing) so the dashboard can link to it.
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';

  // Load the test catalog and patient list once.
  useEffect(() => {
    Promise.all([api.getCatalog(), api.getPatients()])
      .then(([c, p]) => { setCatalog(c); setPatients(p); })
      .catch(setError);
  }, []);

  // Reload orders whenever the filter changes.
  useEffect(() => {
    api.getOrders(statusFilter).then(setOrders).catch(setError);
  }, [statusFilter]);

  function toggleTest(name) {
    setSelectedTests((prev) => (prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name]));
  }

  // Shown before submitting. The server calculates the real total.
  const estimate = selectedTests.reduce((sum, t) => sum + (catalog.tests[t] || 0), 0);

  async function handleCreate(e) {
    e.preventDefault();
    setError(null);
    setMessage('');
    try {
      const order = await api.createOrder(patientId, selectedTests);
      setMessage(`Order created for ${order.patient.name}: ₹${order.totalAmount}`);
      setSelectedTests([]);
      setPatientId('');
      if (!statusFilter || statusFilter === 'Ordered') setOrders([order, ...orders]);
    } catch (err) {
      setError(err);
    }
  }

  // Move one order to its next stage, then replace it in the list with the server's version.
  // If a status filter is active and the order no longer matches it, drop it from the list.
  async function advance(order) {
    const next = catalog.statuses[catalog.statuses.indexOf(order.status) + 1];
    setError(null);
    try {
      const updated = await api.updateStatus(order._id, next);
      const stillMatches = !statusFilter || updated.status === statusFilter;
      setOrders((prev) =>
        stillMatches
          ? prev.map((o) => (o._id === updated._id ? updated : o))
          : prev.filter((o) => o._id !== updated._id)
      );
    } catch (err) {
      setError(err);
    }
  }

  return (
    <>
      <h1>Test orders</h1>
      <ErrorMessage error={error} />
      {message && <div className="success">{message}</div>}

      <div className="grid-2">
        <form className="card" onSubmit={handleCreate}>
          <h2>New order</h2>
          <label>Patient
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
              <option value="">Select patient</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({p.phone})</option>
              ))}
            </select>
          </label>

          <div className="checks">
            <p className="muted" style={{ fontSize: '0.85rem', margin: '0 0 0.4rem' }}>Tests</p>
            {Object.entries(catalog.tests).map(([name, price]) => (
              <label key={name}>
                <input type="checkbox" checked={selectedTests.includes(name)} onChange={() => toggleTest(name)} />
                {name} <span className="muted">₹{price}</span>
              </label>
            ))}
          </div>

          <p><strong>Total: ₹{estimate}</strong></p>
          <button type="submit" disabled={!patientId || selectedTests.length === 0}>Create order</button>
        </form>

        <div className="card">
          <div className="row">
            <h2 style={{ margin: 0, flex: 1 }}>Orders</h2>
            <select
              value={statusFilter}
              onChange={(e) => setSearchParams(e.target.value ? { status: e.target.value } : {})}
            >
              <option value="">All stages</option>
              {catalog.statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          {orders.length === 0 ? (
            <p className="muted">No orders here.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Patient</th><th>Tests</th><th>Amount</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const next = catalog.statuses[catalog.statuses.indexOf(o.status) + 1];
                  return (
                    <tr key={o._id}>
                      <td><Link to={`/orders/${o._id}`}>{o.patient?.name}</Link></td>
                      <td>{o.tests.join(', ')}</td>
                      <td>₹{o.totalAmount}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>
                        {next ? (
                          <button onClick={() => advance(o)} title={`Move to ${next}`}>→ {next}</button>
                        ) : (
                          <span className="muted">Done</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
