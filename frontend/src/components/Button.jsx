import Icon from './Icon.jsx';
import Spinner from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'bg-surface-container text-on-surface border border-outline hover:bg-surface',
  'secondary-filled': 'bg-secondary text-on-secondary hover:opacity-90',
  destructive: 'bg-status-cancelled-bg text-error border border-error/20 hover:bg-error/10',
  ghost: 'text-on-surface hover:bg-surface',
};

/** زر بحالة تحميل: يبقى بعرضه ويتعطل أثناء الإرسال لمنع التكرار */
export default function Button({
  variant = 'primary',
  icon,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const iconColor = variant === 'primary' ? 'text-gold' : '';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`relative inline-flex min-h-12 items-center justify-center gap-sm rounded-md px-xl text-button font-semibold transition duration-[120ms] ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      <span className={`inline-flex items-center gap-sm ${loading ? 'invisible' : ''}`}>
        {icon && <Icon name={icon} className={iconColor} />}
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner />
        </span>
      )}
    </button>
  );
}

/** زر أيقونة فقط، باسم وصفي إلزامي */
export function IconButton({ icon, label, size = 'md', tone = 'default', className = '', ...props }) {
  const sizes = { sm: 'size-9', md: 'size-12' };
  const tones = { default: 'text-on-surface-variant hover:bg-surface', danger: 'text-error hover:bg-status-cancelled-bg' };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full transition duration-[120ms] ${sizes[size]} ${tones[tone]} ${className}`}
      {...props}
    >
      <Icon name={icon} size={size === 'sm' ? 20 : 24} />
    </button>
  );
}
