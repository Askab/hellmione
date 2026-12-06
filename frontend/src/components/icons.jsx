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

export function SendIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <path d="M21 3 10 14" />
      <path d="m21 3-7 18-4-7-7-4 18-7Z" />
    </svg>
  );
}

export function ArrowLeftIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" {...strokeProps} {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function UserIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a7 7 0 0 1 14 0v1" />
    </svg>
  );
}

export function UserPlusIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <circle cx="10" cy="8" r="4" />
      <path d="M3 21v-1a7 7 0 0 1 11-5.7" />
      <path d="M19 15v6" />
      <path d="M16 18h6" />
    </svg>
  );
}

export function KeyIcon(props) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" {...strokeProps} {...props}>
      <circle cx="8" cy="15" r="4" />
      <path d="m10.8 12.2 9.2-9.2" />
      <path d="m17 6 3 3" />
      <path d="m14 9 2 2" />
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

// ── App shell and settings icons ────────────────────────────────────────────

function Icon({ size = 24, children, ...props }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} {...strokeProps} {...props}>
      {children}
    </svg>
  );
}

export const CheckCircleIcon = (props) => (
  <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></Icon>
);
export const CircleIcon = (props) => (
  <Icon {...props}><circle cx="12" cy="12" r="9" /></Icon>
);
export const InfoIcon = (props) => (
  <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 7.5h.01" /></Icon>
);
export const GearIcon = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </Icon>
);
export const CloseIcon = (props) => (
  <Icon {...props}><path d="M6 6l12 12" /><path d="M18 6 6 18" /></Icon>
);
export const PencilIcon = (props) => (
  <Icon {...props}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></Icon>
);
export const ImageIcon = (props) => (
  <Icon {...props}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></Icon>
);
export const UploadCloudIcon = (props) => (
  <Icon {...props}><path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4 4 0 0 1-1 7.9" /><path d="M12 12v8" /><path d="m9 15 3-3 3 3" /></Icon>
);
export const TrashIcon = (props) => (
  <Icon {...props}><path d="M4 7h16" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></Icon>
);
export const BrushIcon = (props) => (
  <Icon {...props}><path d="M18.4 3.6a2 2 0 0 1 2.8 2.8L12 15.6 8.4 12Z" /><path d="M8 13.5c-2 0-3.5 1.5-3.5 3.5 0 1.5-1 2.5-2 3 3 1 7.5.5 8.5-3" /></Icon>
);
export const SmileIcon = (props) => (
  <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" /><path d="M9 9.5h.01" /><path d="M15 9.5h.01" /></Icon>
);
export const LogoutIcon = (props) => (
  <Icon {...props}><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M9 12h12" /><path d="m17 8 4 4-4 4" /></Icon>
);
export const SaveIcon = (props) => (
  <Icon {...props}><path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2Z" /><path d="M8 3v5h7V3" /><rect x="7" y="13" width="10" height="6" rx="1" /></Icon>
);
export const PlusIcon = (props) => (
  <Icon {...props}><path d="M12 5v14" /><path d="M5 12h14" /></Icon>
);
export const SearchIcon = (props) => (
  <Icon {...props}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon>
);
export const SortIcon = (props) => (
  <Icon {...props}><path d="M7 4v16" /><path d="m3 8 4-4 4 4" /><path d="M17 20V4" /><path d="m13 16 4 4 4-4" /></Icon>
);
export const GridIcon = (props) => (
  <Icon {...props}><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></Icon>
);
export const ListIcon = (props) => (
  <Icon {...props}><path d="M9 6h11" /><path d="M9 12h11" /><path d="M9 18h11" /><path d="M4 6h.01" /><path d="M4 12h.01" /><path d="M4 18h.01" /></Icon>
);
export const MonitorIcon = (props) => (
  <Icon {...props}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8" /><path d="M12 16v4" /></Icon>
);
export const AngleIcon = (props) => (
  <Icon {...props}><path d="M4 20h16" /><path d="M4 20 16 6" /><path d="M10 20a6 6 0 0 0-2-4.5" /></Icon>
);
export const SparklesIcon = (props) => (
  <Icon {...props}><path d="M12 3v4" /><path d="M12 17v4" /><path d="M3 12h4" /><path d="M17 12h4" /><path d="m6 6 2 2" /><path d="m16 16 2 2" /><path d="m6 18 2-2" /><path d="m16 8 2-2" /></Icon>
);
export const MessagesIcon = (props) => (
  <Icon {...props}><path d="M4 5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /><path d="M7 9.5h6" /><path d="M7 12.5h4" /></Icon>
);
export const WindowIcon = (props) => (
  <Icon {...props}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18" /></Icon>
);
export const UsersIcon = (props) => (
  <Icon {...props}><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1a6 6 0 0 1 12 0v1" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14a4.5 4.5 0 0 1 4 4.5V20" /></Icon>
);
export const HashIcon = (props) => (
  <Icon {...props}><path d="M5 9h15" /><path d="M4 15h15" /><path d="M10 3 8 21" /><path d="M16 3l-2 18" /></Icon>
);
export const BracketsIcon = (props) => (
  <Icon {...props}><path d="M8 4H5v16h3" /><path d="M16 4h3v16h-3" /></Icon>
);
export const TagIcon = (props) => (
  <Icon {...props}><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z" /><circle cx="7.5" cy="7.5" r="1.5" /></Icon>
);
export const PaletteIcon = (props) => (
  <Icon {...props}><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.5-1.5-2-1.5-3.5 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4-4-7-9-7Z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></Icon>
);
export const FileIcon = (props) => (
  <Icon {...props}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" /><path d="M14 3v6h6" /><path d="M9 14h6" /></Icon>
);
export const ChevronDownIcon = (props) => (
  <Icon {...props}><path d="m6 9 6 6 6-6" /></Icon>
);
export const CameraIcon = (props) => (
  <Icon {...props}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.5" /></Icon>
);
export const MessageCircleIcon = (props) => (
  <Icon {...props}><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.4A8.5 8.5 0 1 1 21 12Z" /><path d="M8 12h.01" /><path d="M12 12h.01" /><path d="M16 12h.01" /></Icon>
);
export const TextFormatIcon = (props) => (
  <Icon {...props}><path d="M4 18 9 5l5 13" /><path d="M6 13.5h6" /><path d="M16 10h5" /><path d="M18.5 7.5v5" /></Icon>
);
export const RingIcon = (props) => (
  <Icon {...props}><circle cx="12" cy="12" r="8" strokeDasharray="3 3" /><circle cx="12" cy="12" r="4" /></Icon>
);
export const MicIcon = (props) => (
  <Icon {...props}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></Icon>
);
export const HeadphonesIcon = (props) => (
  <Icon {...props}><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="14" width="5" height="7" rx="2" /><rect x="16" y="14" width="5" height="7" rx="2" /></Icon>
);
export const UndoIcon = (props) => (
  <Icon {...props}><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></Icon>
);
export const RedoIcon = (props) => (
  <Icon {...props}><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h3" /></Icon>
);
export const ShieldLockIcon = (props) => (
  <Icon {...props}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z" /><rect x="9" y="11" width="6" height="5" rx="1" /><path d="M10 11V9.5a2 2 0 0 1 4 0V11" /></Icon>
);

// ── Call icons ──────────────────────────────────────────────────────────────

export const PhoneIcon = (props) => (
  <Icon {...props}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></Icon>
);
export const PhoneOffIcon = (props) => (
  <Icon {...props}>
    <path d="M10.7 13.3a11 11 0 0 0 3.8 2.2L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 6.6 15.4" />
    <path d="M4.2 11.7A16 16 0 0 1 3 6a2 2 0 0 1 2-2h4l2 5-2.5 1.5" />
    <path d="m2 2 20 20" />
  </Icon>
);
export const MicOffIcon = (props) => (
  <Icon {...props}>
    <path d="M15 9.3V6a3 3 0 0 0-5.7-1.3" />
    <path d="M9 9v2a3 3 0 0 0 5.1 2.1" />
    <path d="M19 11a7 7 0 0 1-1.1 3.7" />
    <path d="M5 11a7 7 0 0 0 10.7 6" />
    <path d="M12 18v3" />
    <path d="m2 2 20 20" />
  </Icon>
);
export const HeadphonesOffIcon = (props) => (
  <Icon {...props}>
    <path d="M4 15v-3a8 8 0 0 1 12.3-6.7" />
    <path d="M20 12v3" />
    <rect x="3" y="14" width="5" height="7" rx="2" />
    <path d="M16 16v3a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3" />
    <path d="m2 2 20 20" />
  </Icon>
);
export const VolumeIcon = (props) => (
  <Icon {...props}><path d="M4 9h4l5-4v14l-5-4H4Z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></Icon>
);
export const VideoIcon = (props) => (
  <Icon {...props}><rect x="2" y="6" width="14" height="12" rx="2" /><path d="m16 10 6-3v10l-6-3" /></Icon>
);
export const VideoOffIcon = (props) => (
  <Icon {...props}><path d="M10.5 6H14a2 2 0 0 1 2 2v3.5l6-4.5v10" /><path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2" /><path d="m2 2 20 20" /></Icon>
);
export const ScreenShareIcon = (props) => (
  <Icon {...props}><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /><path d="m9 10 3-3 3 3" /><path d="M12 7v6" /></Icon>
);
export const ScreenShareOffIcon = (props) => (
  <Icon {...props}><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /><path d="m9 7 6 6" /><path d="m15 7-6 6" /></Icon>
);
export const MaximizeIcon = (props) => (
  <Icon {...props}><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></Icon>
);
export const PaperclipIcon = (props) => (
  <Icon {...props}><path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5" /></Icon>
);
export const DownloadIcon = (props) => (
  <Icon {...props}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></Icon>
);
export const PlayIcon = (props) => (
  <Icon {...props}><path d="M7 4v16l13-8Z" fill="currentColor" /></Icon>
);
export const PauseIcon = (props) => (
  <Icon {...props}><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" /><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" /></Icon>
);
export const ChevronLeftIcon = (props) => (
  <Icon {...props}><path d="m15 18-6-6 6-6" /></Icon>
);
export const ChevronRightIcon = (props) => (
  <Icon {...props}><path d="m9 18 6-6-6-6" /></Icon>
);
export const FolderIcon = (props) => (
  <Icon {...props}><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></Icon>
);
export const StarIcon = ({ filled = false, ...props }) => (
  <Icon {...props}>
    <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z" fill={filled ? 'currentColor' : 'none'} />
  </Icon>
);
export const TrendingIcon = (props) => (
  <Icon {...props}><path d="m3 17 6-6 4 4 8-8" /><path d="M14 7h7v7" /></Icon>
);
export const PinIcon = (props) => (
  <Icon {...props}><path d="M9 4h6l-1 6 4 3v2H6v-2l4-3Z" /><path d="M12 15v6" /></Icon>
);
export const BellOffIcon = (props) => (
  <Icon {...props}><path d="M8.7 3.6A6 6 0 0 1 18 8c0 3 .7 5 1.5 6.3" /><path d="M17 17H3s3-2 3-9c0-.6.1-1.2.2-1.7" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /><path d="m2 2 20 20" /></Icon>
);
export const BellIcon = (props) => (
  <Icon {...props}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></Icon>
);
