import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function Orders() {
  const [catalog, setCatalog] = useState({ tests: {}, statuses: [] });
  const [patients, setPatients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [selectedTests, setSelectedTests] = useState([]);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  // The dashboard links to orders by status.
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';

  useEffect(() => {
    Promise.all([api.getCatalog(), api.getPatients()])
      .then(([testCatalog, patientList]) => {
        setCatalog(testCatalog);
        setPatients(patientList);
      })
      .catch(setError);
  }, []);

  useEffect(() => {
    api.getOrders(statusFilter).then(setOrders).catch(setError);
  }, [statusFilter]);

  function toggleTest(name) {
    setSelectedTests((current) => {
      if (current.includes(name)) {
        return current.filter((test) => test !== name);
      }
      return [...current, name];
    });
  }

  // The server calculates the final amount when saving the order.
  let estimate = 0;
  for (const test of selectedTests) {
    estimate += catalog.tests[test] || 0;
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(null);
    setMessage('');
    try {
      const order = await api.createOrder(patientId, selectedTests);
      setMessage(`Order created for ${order.patient.name}: ₹${order.totalAmount}`);
      setSelectedTests([]);
      setPatientId('');
      if (!statusFilter || statusFilter === 'Ordered') {
        setOrders([order, ...orders]);
      }
    } catch (err) {
      setError(err);
    }
  }

  async function advance(order, nextStatus) {
    setError(null);
    try {
      const updated = await api.updateStatus(order._id, nextStatus);
      setOrders((current) => {
        if (statusFilter && updated.status !== statusFilter) {
          return current.filter((item) => item._id !== updated._id);
        }
        return current.map((item) => item._id === updated._id ? updated : item);
      });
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
              {patients.map((patient) => (
                <option key={patient._id} value={patient._id}>{patient.name} ({patient.phone})</option>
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
              {catalog.statuses.map((status) => <option key={status}>{status}</option>)}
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
                {orders.map((order) => {
                  const index = catalog.statuses.indexOf(order.status);
                  const next = catalog.statuses[index + 1];
                  return (
                    <tr key={order._id}>
                      <td><Link to={`/orders/${order._id}`}>{order.patient?.name}</Link></td>
                      <td>{order.tests.join(', ')}</td>
                      <td>₹{order.totalAmount}</td>
                      <td><StatusBadge status={order.status} /></td>
                      <td>
                        {next ? (
                          <button onClick={() => advance(order, next)} title={`Move to ${next}`}>→ {next}</button>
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
