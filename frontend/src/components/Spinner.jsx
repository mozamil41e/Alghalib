export default function Spinner({ className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

export function FullScreenLoader({ label }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-md text-on-surface-variant" role="status">
      <Spinner className="size-8 text-primary" />
      <span className="text-label">{label}</span>
    </div>
  );
}
