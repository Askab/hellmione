// Simple inline SVG icons. They inherit color from `currentColor`.

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
};

export function MailIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

export function LockIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14.5v2.5" />
    </svg>
  );
}

export function EyeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" {...strokeProps} {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EyeOffIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" {...strokeProps} {...props}>
      <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2" />
      <path d="M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

export function LoginIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
      <path d="M3 12h12" />
      <path d="m11 8 4 4-4 4" />
    </svg>
  );
}

export function LayersIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" {...strokeProps} {...props}>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
      <path d="m3 17 9 5 9-5" />
    </svg>
  );
}

// Chat bubble with three people – the Hellmione logo mark
export function LogoIcon(props) {
  return (
    <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true" focusable="false" {...props}>
      <path
        fill="currentColor"
        d="M24 4C12.4 4 3 11.9 3 21.6c0 4.6 2.1 8.8 5.6 11.9L6.5 43.2l10.2-5.3c2.3.7 4.7 1 7.3 1 11.6 0 21-7.9 21-17.6S35.6 4 24 4Z"
      />
      <g fill="#12161b">
        <circle cx="24" cy="15.5" r="4" />
        <path d="M16.5 29c0-4.2 3.4-7.3 7.5-7.3s7.5 3.1 7.5 7.3v1h-15v-1Z" />
        <circle cx="14" cy="18" r="3.2" />
        <path d="M8 30v-.8c0-3.4 2.7-5.8 6-5.8 1.1 0 2.1.3 3 .7a9.4 9.4 0 0 0-2.4 5.9H8Z" />
        <circle cx="34" cy="18" r="3.2" />
        <path d="M40 30v-.8c0-3.4-2.7-5.8-6-5.8-1.1 0-2.1.3-3 .7a9.4 9.4 0 0 1 2.4 5.9H40Z" />
      </g>
    </svg>
  );
}
