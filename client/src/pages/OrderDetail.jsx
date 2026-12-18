import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

// One order: patient details, tests, and the full history of status changes.
export default function OrderDetail() {
  const { id } = useParams(); // the :id part of /orders/:id
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getOrder(id).then(setOrder).catch(setError);
  }, [id]);

  if (error) return <><Link to="/orders">← Back to orders</Link><p /><ErrorMessage error={error} /></>;
  if (!order) return <p className="muted">Loading…</p>;

  return (
    <>
      <Link to="/orders">← Back to orders</Link>
      <h1 style={{ marginTop: '0.75rem' }}>
        Order for {order.patient.name} <StatusBadge status={order.status} />
      </h1>

      <div className="grid-2">
        <div className="card">
          <h2>Details</h2>
          <p><strong>Patient:</strong> {order.patient.name}, {order.patient.age} y, {order.patient.gender}</p>
          <p><strong>Phone:</strong> {order.patient.phone}</p>
          <p><strong>Tests:</strong> {order.tests.join(', ')}</p>
          <p><strong>Total:</strong> ₹{order.totalAmount}</p>
          <p className="muted">Order ID: {order._id}</p>
        </div>

        <div className="card">
          <h2>History</h2>
          <ul className="timeline">
            {order.history.map((h, i) => (
              <li key={i}>
                <strong>{h.status}</strong>
                <div className="muted">{new Date(h.at).toLocaleString('en-IN')}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
