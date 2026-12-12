function SvgIcon({
  children,
  className = 'h-4 w-4 shrink-0',
  viewBox = '0 0 20 20',
  strokeWidth = '1.75',
}) {
  return (
    <svg
      viewBox={viewBox}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconDashboard({ className }) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="11" y="3" width="6" height="4" rx="1" />
      <rect x="11" y="9" width="6" height="8" rx="1" />
      <rect x="3" y="11" width="6" height="6" rx="1" />
    </SvgIcon>
  );
}

export function IconReport({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M5 3.5h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z" />
      <path d="M7.5 8h5M7.5 11.5h3.5" />
    </SvgIcon>
  );
}

export function IconCategory({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M3.5 10.2V4.5a1 1 0 0 1 1-1h5.7a1 1 0 0 1 .7.3l5.3 5.3a1 1 0 0 1 0 1.4l-5.7 5.7a1 1 0 0 1-1.4 0l-5.3-5.3a1 1 0 0 1-.3-.7z" />
      <circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
    </SvgIcon>
  );
}

export function IconLocation({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M10 17s5-4.3 5-8a5 5 0 1 0-10 0c0 3.7 5 8 5 8z" />
      <circle cx="10" cy="9" r="1.5" />
    </SvgIcon>
  );
}

export function IconTechnician({ className }) {
  return (
    <SvgIcon className={className}>
      <circle cx="10" cy="7" r="2.75" />
      <path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" />
    </SvgIcon>
  );
}

export function IconParts({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M10 3.5l6 3.2v6.6l-6 3.2-6-3.2V6.7l6-3.2z" />
      <path d="M4 6.7l6 3.3 6-3.3M10 10v6.5" />
    </SvgIcon>
  );
}

export function IconSun({ className }) {
  return (
    <SvgIcon className={className}>
      <circle cx="10" cy="10" r="3" />
      <path d="M10 3v1.5M10 15.5V17M5.05 5.05l1.06 1.06M13.89 13.89l1.06 1.06M3 10h1.5M15.5 10H17M5.05 14.95l1.06-1.06M13.89 6.11l1.06-1.06" />
    </SvgIcon>
  );
}

export function IconMoon({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M16.5 11.4A6.5 6.5 0 0 1 8.6 3.5a6.5 6.5 0 1 0 7.9 7.9z" />
    </SvgIcon>
  );
}

export function IconChevronDown({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M5.5 7.5L10 12l4.5-4.5" />
    </SvgIcon>
  );
}

export function IconChevronLeft({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M12.5 5.5L8 10l4.5 4.5" />
    </SvgIcon>
  );
}

export function IconCheck({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M4.5 10.5l3.5 3.5 7.5-7.5" />
    </SvgIcon>
  );
}

export function IconClose({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M5 5l10 10M15 5L5 15" />
    </SvgIcon>
  );
}

export function IconMenu({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" />
    </SvgIcon>
  );
}

export function IconPlus({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M10 4.5v11M4.5 10h11" />
    </SvgIcon>
  );
}

export function IconSearch({ className }) {
  return (
    <SvgIcon className={className}>
      <circle cx="9" cy="9" r="5" />
      <path d="M13 13l3.5 3.5" />
    </SvgIcon>
  );
}

export function IconRefresh({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M16 10a6 6 0 1 1-1.7-4.2" />
      <path d="M16 4v3.5h-3.5" />
    </SvgIcon>
  );
}

export function IconArrowRight({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </SvgIcon>
  );
}

export function IconSliders({ className }) {
  return (
    <SvgIcon className={className}>
      <path d="M3.5 6h13M3.5 14h13" />
      <circle cx="7" cy="6" r="1.75" />
      <circle cx="13" cy="14" r="1.75" />
    </SvgIcon>
  );
}

export function IconStatus({ status, className = 'h-3.5 w-3.5 shrink-0' }) {
  if (status === 'Dilaporkan') {
    return (
      <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={`${className} text-ink-muted`}>
        <circle cx="8" cy="8" r="5.5" />
      </SvgIcon>
    );
  }
  if (status === 'Ditugaskan') {
    return (
      <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={`${className} text-accent-ink`}>
        <circle cx="8" cy="8" r="5.5" />
        <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
      </SvgIcon>
    );
  }
  if (status === 'Dikerjakan') {
    return (
      <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={`${className} text-accent-ink`}>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 2.5A5.5 5.5 0 0 1 13.5 8H8V2.5z" fill="currentColor" stroke="none" />
      </SvgIcon>
    );
  }
  if (status === 'Selesai') {
    return (
      <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={`${className} text-success`}>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M5.5 8.2l1.7 1.7 3.3-3.5" />
      </SvgIcon>
    );
  }
  if (status === 'Ditolak') {
    return (
      <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={`${className} text-ink-muted`}>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M6 6l4 4M10 6l-4 4" />
      </SvgIcon>
    );
  }
  return (
    <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={`${className} text-ink-muted`}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M5.5 10.5l5-5" />
    </SvgIcon>
  );
}

export function IconAlertCircle({ className = 'h-3.5 w-3.5 shrink-0' }) {
  return (
    <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={className}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5v3.2M8 10.8h.01" />
    </SvgIcon>
  );
}

export function IconDuplicate({ className = 'h-3.5 w-3.5 shrink-0' }) {
  return (
    <SvgIcon viewBox="0 0 16 16" strokeWidth="1.6" className={className}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <path d="M6 13h6a1 1 0 0 0 1-1V6" />
    </SvgIcon>
  );
}
