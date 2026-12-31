function CrownSvg() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 17.5h18l-1.4-9-4.6 3.5-3-6-3 6-4.6-3.5-1.4 9zm1.2 2a.9.9 0 100 1.8h15.6a.9.9 0 100-1.8H4.2z" />
    </svg>
  );
}

function SparkleSvg() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9L12 2.5zm6.4 12l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
    </svg>
  );
}

function AlertSvg() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 3.5h.01" />
    </svg>
  );
}

function WarningSvg() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8.5v4.5m0 3.5h.01" />
    </svg>
  );
}

function HeartSvg() {
  return (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function DuozaToastIcon({ type = 'info', variant }) {
  if (variant === 'crown-gold') {
    return (
      <span className="w-9 h-9 rounded-xl bg-[#E3C3B0] text-[#56344F] flex items-center justify-center shrink-0 shadow-[0_6px_14px_-4px_rgba(200,154,103,0.45)]">
        <CrownSvg />
      </span>
    );
  }

  if (variant === 'crown-plus' || variant === 'crown') {
    return (
      <span className="w-9 h-9 rounded-xl bg-[#56344F] text-[#FFF9F6] flex items-center justify-center shrink-0 shadow-[0_6px_14px_-4px_rgba(86,52,79,0.4)]">
        <CrownSvg />
      </span>
    );
  }

  switch (type) {
    case 'success':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#D96B88] text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-4px_rgba(217,107,136,0.45)]">
          <SparkleSvg />
        </span>
      );
    case 'error':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#BE4D5C] text-white flex items-center justify-center shrink-0">
          <AlertSvg />
        </span>
      );
    case 'warning':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#E3C3B0] text-[#56344F] flex items-center justify-center shrink-0">
          <WarningSvg />
        </span>
      );
    default:
      return (
        <span className="w-9 h-9 rounded-xl bg-[#56344F] text-white flex items-center justify-center shrink-0">
          <HeartSvg />
        </span>
      );
  }
}

export function DuozaToastCloseButton({ closeToast }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        closeToast?.(true);
      }}
      aria-label="Close notification"
      className="duoza-toast-close"
    >
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
}

export function DuozaToastMessage({ title, description, badge }) {
  return (
    <div className="min-w-0 pr-1">
      <div className="flex items-center gap-1.5">
        <p className="text-[13px] font-bold text-[#29202B] leading-tight tracking-[-0.01em] truncate">
          {title}
        </p>
        {badge && (
          <span
            className={`shrink-0 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold uppercase tracking-wider leading-none ${
              badge === 'Gold'
                ? 'bg-[#E3C3B0]/35 text-[#8A5F42]'
                : 'bg-[#F3E8EF] text-[#56344F]'
            }`}
          >
            {badge}
          </span>
        )}
      </div>
      {description && (
        <p className="text-[11.5px] text-[#706472] mt-0.5 leading-snug">
          {description}
        </p>
      )}
    </div>
  );
}
