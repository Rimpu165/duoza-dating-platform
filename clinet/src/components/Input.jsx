function Input({ label, type = 'text', value, onChange, placeholder, error }) {
  return (
    <div className="mb-4 text-left">
      <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full px-4 py-2.5 border rounded-2xl bg-white text-sm text-[#29202B] placeholder:text-[#706472]/60 focus:outline-none focus:ring-3 transition ${
          error
            ? 'border-[#BE4D5C] focus:ring-[#BE4D5C]/20'
            : 'border-[#F3E8EF] focus:ring-[#D96B88]/20 focus:border-[#D96B88]'
        }`}
      />
      {error && <p className="text-xs text-[#BE4D5C] mt-1 font-medium">{error}</p>}
    </div>
  );
}

export default Input;
