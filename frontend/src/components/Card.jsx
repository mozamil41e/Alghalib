export default function Card({ as: Tag = 'section', className = '', children, ...props }) {
  return (
    <Tag className={`rounded-lg border border-outline bg-surface-container shadow-card ${className}`} {...props}>
      {children}
    </Tag>
  );
}

export function CardTitle({ icon, children, action }) {
  return (
    <div className="flex items-center justify-between gap-md">
      <h2 className="flex items-center gap-sm text-title font-semibold">
        {icon}
        {children}
      </h2>
      {action}
    </div>
  );
}
