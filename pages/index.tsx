import Link from 'next/link';

export default function Home() {
  return (
    <div className="container">
      <h1>AI Finance — Starter</h1>
      <p>A Next.js + Supabase + D3 starter app.</p>
      <ul>
        <li><Link href='/dashboard'>Dashboard</Link></li>
      </ul>
    </div>
  );
}
