import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';

const emptyForm = { name: '', age: '', gender: '', phone: '' };

export default function Patients() {
  const [form, setForm] = useState(emptyForm);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      api.getPatients(search).then(setPatients).catch(setError);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setMessage('');
    setSaving(true);
    try {
      const created = await api.createPatient({ ...form, age: Number(form.age) });
      setPatients([created, ...patients]);
      setForm(emptyForm);
      setMessage(`${created.name} registered.`);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1>Patients</h1>
      <div className="grid-2">
        <form className="card" onSubmit={handleSubmit}>
          <h2>Register patient</h2>
          <ErrorMessage error={error} />
          {message && <div className="success">{message}</div>}

          <label>Full name
            <input name="name" value={form.name} onChange={handleChange} required minLength={2} />
          </label>
          <label>Age
            <input name="age" type="number" min="0" max="120" value={form.age} onChange={handleChange} required />
          </label>
          <label>Gender
            <select name="gender" value={form.gender} onChange={handleChange} required>
              <option value="">Select</option>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </label>
          <label>Mobile number
            <input name="phone" value={form.phone} onChange={handleChange} required
              pattern="[6-9][0-9]{9}" title="10-digit mobile number starting with 6-9" />
          </label>
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Register'}</button>
        </form>

        <div className="card">
          <h2>All patients</h2>
          <div className="row">
            <input placeholder="Search by name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {patients.length === 0 ? (
            <p className="muted">No patients found.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th></tr>
              </thead>
              <tbody>
                {patients.map((patient) => (
                  <tr key={patient._id}>
                    <td>{patient.name}</td>
                    <td>{patient.age}</td>
                    <td>{patient.gender}</td>
                    <td>{patient.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
