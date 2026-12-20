export default function StatusBadge({ status }) {
  const className = 'badge badge-' + status.toLowerCase().replace(/\s+/g, '-');
  return <span className={className}>{status}</span>;
}
