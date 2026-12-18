// A coloured label for an order's status. The colour comes from a CSS class.
export default function StatusBadge({ status }) {
  const cls = 'badge badge-' + status.toLowerCase().replace(/\s+/g, '-');
  return <span className={cls}>{status}</span>;
}
