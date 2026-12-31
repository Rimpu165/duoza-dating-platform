function Button({ label, onClick, type = 'button', variant = 'primary', disabled = false }) {
  const styles =
    variant === 'primary'
      ? 'bg-[#D96B88] text-white shadow-[0_8px_20px_-8px_rgba(217,107,136,0.55)] hover:bg-[#C55774]'
      : variant === 'dark'
      ? 'bg-[#29202B] text-white hover:bg-[#56344F]'
      : variant === 'gold'
      ? 'bg-[#E3C3B0] text-white hover:bg-[#B98E76]'
      : 'border border-[#F3E8EF] bg-white text-[#29202B] hover:border-[#D96B88]/60 hover:bg-[#FFF9F6]';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`w-full py-3 px-5 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer disabled:opacity-50 ${styles}`}
    >
      {label}
    </button>
  );
}

export default Button;
