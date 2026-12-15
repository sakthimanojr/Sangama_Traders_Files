import './globals.css';
import Nav from '@/components/Nav';

export const metadata = { title: 'Sangama App', description: 'Export documents and accounts for Sangama Traders', icons: { icon: '/emblem.png' } };
export default function RootLayout({ children }) {
  return (<html lang="en"><body><Nav />{children}</body></html>);
}
