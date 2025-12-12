const areaStyles = [
  { border: 'border-blue-700', bg: 'bg-blue-100', text: 'text-blue-900', badge: 'bg-blue-700 text-white' },
  { border: 'border-amber-700', bg: 'bg-amber-100', text: 'text-amber-900', badge: 'bg-amber-700 text-white' },
  { border: 'border-emerald-700', bg: 'bg-emerald-100', text: 'text-emerald-900', badge: 'bg-emerald-700 text-white' },
  { border: 'border-purple-700', bg: 'bg-purple-100', text: 'text-purple-900', badge: 'bg-purple-700 text-white' },
  { border: 'border-rose-700', bg: 'bg-rose-100', text: 'text-rose-900', badge: 'bg-rose-700 text-white' },
  { border: 'border-cyan-700', bg: 'bg-cyan-100', text: 'text-cyan-900', badge: 'bg-cyan-700 text-white' },
];

export const getAreaStyle = (areaId?: string | null) => {
  if (!areaId) {
    return { border: 'border-gray-500', bg: 'bg-white', text: 'text-gray-800', badge: 'bg-slate-600 text-white' };
  }
  const idx = Math.abs(areaId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) % areaStyles.length;
  return areaStyles[idx];
};
