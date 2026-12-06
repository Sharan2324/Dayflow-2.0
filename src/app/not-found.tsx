import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ color: '#7772e4', fontWeight: 700 }}>404</p>
        <h1>Page not found</h1>
        <p style={{ color: '#7b8493', margin: '12px 0 20px' }}>That DayFlow page does not exist yet.</p>
        <Link href="/" style={{ color: '#625ed2', fontWeight: 700 }}>Return to your dashboard</Link>
      </div>
    </main>
  );
}
