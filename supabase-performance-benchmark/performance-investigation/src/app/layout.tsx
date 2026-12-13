import './globals.css';
import Link from 'next/link';
export const metadata={title:'Supabase Performance Benchmark – To-Do List',description:'Local Supabase CRUD and performance benchmark'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><div className="mx-auto max-w-7xl p-5"><header className="mb-7 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Supabase Performance Benchmark</h1><p className="muted">To-Do List · local test project</p></div><nav className="flex gap-5"><Link href="/">Tasks</Link><Link href="/benchmark">Benchmark</Link></nav></header>{children}</div></body></html>}
