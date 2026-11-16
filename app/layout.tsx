import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title:'123 Pickleball Court | P19 Avenue', description:'รู้จัก 123 Pickleball Court สนามในร่ม 4 คอร์ต P19 Avenue พุทธบูชา พร้อมราคา ภาพบรรยากาศ และระบบจองสนาม', robots:{index:false,follow:false}, icons:{icon:'/favicon.svg'} };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="th"><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@100..900&display=swap" rel="stylesheet"/></head><body>{children}</body></html>; }
