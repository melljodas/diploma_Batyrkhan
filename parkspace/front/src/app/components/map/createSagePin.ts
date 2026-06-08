import L from 'leaflet';

export interface SagePinOptions {
  price: number;
  unit: string;
  selected?: boolean;
  variant?: 'filled' | 'outline';
}

export function createSagePin({ price, unit, selected, variant = 'filled' }: SagePinOptions): L.DivIcon {
  const filled = selected
    ? { bg: '#1A1815', color: '#FFFFFF', border: '#FFFFFF' }
    : variant === 'filled'
    ? { bg: '#7A8B5C', color: '#FFFFFF', border: '#FFFFFF' }
    : { bg: '#FFFFFF', color: '#3D4A28', border: '#FFFFFF' };
  const scale = selected ? 'transform: scale(1.1);' : '';
  const html = `<div style="background:${filled.bg};color:${filled.color};border:2px solid ${filled.border};padding:4px 9px;border-radius:9999px;font-size:11px;font-weight:700;box-shadow:0 6px 16px rgba(58,72,40,.3);${scale}transition:transform .22s ease,background .22s ease;white-space:nowrap">${price} ${unit}</div>`;
  return L.divIcon({ className: '', html, iconSize: [80, 26], iconAnchor: [40, 13] });
}
