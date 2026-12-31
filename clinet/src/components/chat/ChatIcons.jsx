function Icon({ children, className = 'w-4 h-4', viewBox = '0 0 24 24', ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function PhoneIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </Icon>
  );
}

export function VideoIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <rect x="2" y="6" width="14" height="12" rx="2.5" />
      <path d="m16 10 5-3v10l-5-3z" />
    </Icon>
  );
}

export function VideoOffIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <path d="M10.66 6H14a2 2 0 0 1 2 2v2.34l1 1L22 8v8" />
      <path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </Icon>
  );
}

export function SearchIcon({ className = 'w-[17px] h-[17px]' }) {
  return (
    <Icon className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </Icon>
  );
}

export function MoreVerticalIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="5.5" r="1.65" />
      <circle cx="12" cy="12" r="1.65" />
      <circle cx="12" cy="18.5" r="1.65" />
    </svg>
  );
}

export function MicIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="17" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </Icon>
  );
}

export function MicOffIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <line x1="2" y1="2" x2="22" y2="22" />
      <path d="M18.89 13.23A7.12 7.12 0 0 0 19 10" />
      <path d="M5 10a7 7 0 0 0 11.4 5.45" />
      <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
      <path d="M9 9v1a3 3 0 0 0 5.12 2.12" />
      <line x1="12" y1="17" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </Icon>
  );
}

export function VolumeIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </Icon>
  );
}

export function SwitchCameraIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </Icon>
  );
}

export function PlusIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </Icon>
  );
}

export function SmileIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8.5 14.5s1.4 2 3.5 2 3.5-2 3.5-2" />
      <line x1="9" y1="9.5" x2="9.01" y2="9.5" strokeWidth="2.4" />
      <line x1="15" y1="9.5" x2="15.01" y2="9.5" strokeWidth="2.4" />
    </Icon>
  );
}

export function ImageIcon({ className = 'w-4 h-4' }) {
  return (
    <Icon className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m21 15-4.5-4.5L7 20" />
    </Icon>
  );
}

export function FilmIcon({ className = 'w-4 h-4' }) {
  return (
    <Icon className={className}>
      <rect x="2" y="4" width="20" height="16" rx="2.5" />
      <line x1="7" y1="4" x2="7" y2="20" />
      <line x1="17" y1="4" x2="17" y2="20" />
      <line x1="2" y1="12" x2="22" y2="12" />
    </Icon>
  );
}

export function FileTextIcon({ className = 'w-4 h-4' }) {
  return (
    <Icon className={className}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </Icon>
  );
}

export function ForwardIcon({ className = 'w-3 h-3' }) {
  return (
    <Icon className={className}>
      <polyline points="15 17 20 12 15 7" />
      <path d="M4 18v-2a4 4 0 0 1 4-4h12" />
    </Icon>
  );
}

export function PhoneOffIcon({ className = 'w-4 h-4' }) {
  return (
    <Icon className={className}>
      <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91" />
      <line x1="22" y1="2" x2="2" y2="22" />
    </Icon>
  );
}

export function PhoneMissedIcon({ className = 'w-4 h-4' }) {
  return (
    <Icon className={className}>
      <line x1="22" y1="2" x2="16" y2="8" />
      <line x1="16" y1="2" x2="22" y2="8" />
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </Icon>
  );
}
