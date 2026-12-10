export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const u = (p: string) => base + (p.startsWith('/') ? p : '/' + p);
export const siteName = "IndigoOak Christie's International Real Estate";
export const nav = [
  { href: '/buy/', label: 'Buy' },
  { href: '/sell/', label: 'Sell' },
  { href: '/communities/', label: 'Communities' },
  { href: '/offices/', label: 'Offices' },
  { href: '/journal/', label: 'Journal' },
];
