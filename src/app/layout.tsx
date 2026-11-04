"use client"

import './globals.css';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { Info, Mail, MessageSquare, ExternalLink, Shield, UserCircle, Activity } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { AuthProvider } from "@/providers/auth-provider";

// Helper to get breadcrumb / title from path
const routeTitles: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard", subtitle: "Ringkasan Operasional & Finansial" },
  "/packages": { title: "Paket Layanan", subtitle: "Kelola Produk & Kecepatan Internet" },
  "/psb": { title: "Pemasangan Baru (PSB)", subtitle: "Permintaan Pasang Baru & Kontrak" },
  "/customers": { title: "Data Pelanggan", subtitle: "Manajemen Pelanggan Aktif & Pasif" },
  "/isolated": { title: "User Terisolir", subtitle: "Pelanggan Melewati Batas Bayar" },
  "/inactive": { title: "User Nonaktif", subtitle: "Arsip Pelanggan Berhenti Langganan" },
  "/payments": { title: "Riwayat Pembayaran", subtitle: "Catatan Transaksi & Tagihan" },
  "/billing": { title: "Daftar Tagihan", subtitle: "Manajemen Invoice & Cetak Kwitansi" },
  "/issues": { title: "Laporan Gangguan", subtitle: "Tiket Trouble & Penanganan Lapangan" },
  "/technician": { title: "Menu Teknisi", subtitle: "Alat Diagnostik & Gateway Jaringan" },
  "/users": { title: "Manajemen User", subtitle: "Hak Akses & Akun Karyawan" },
  "/settings": { title: "Pengaturan Sistem", subtitle: "Profil Perusahaan & Tema" },
};

function MainLayoutContent({ children }: { children: React.ReactNode }) {
  const { isLoggedIn, isLoading, username, role } = useAuth();
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  const currentRoute = useMemo(() => {
    return routeTitles[pathname] || { title: "MTNET System", subtitle: "Aplikasi Manajemen Internet" };
  }, [pathname]);

  if (isLoading) {
    return (
      <div className="bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-3xl bg-primary/10 border-2 border-primary/30 animate-pulse flex items-center justify-center">
            <img src="/icons/icon-192x192.png" alt="Loading" className="w-10 h-10 object-contain" />
          </div>
          <div className="absolute inset-0 rounded-3xl border-2 border-primary border-t-transparent animate-spin" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 animate-pulse">Menghubungkan ke Cloud...</p>
      </div>
    );
  }

  return (
    <>
      {isLoginPage ? (
        children
      ) : (
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset className="bg-transparent min-h-screen flex flex-col">
            {/* Modern Clean Topbar */}
            <header className="h-16 shrink-0 border-b border-border/80 px-4 md:px-6 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between transition-colors">
              <div className="flex items-center gap-3">
                <SidebarTrigger className="h-9 w-9 rounded-xl border border-border/80 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" />
                <div className="hidden sm:block">
                  <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                    {currentRoute.title}
                  </h1>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-none">
                    {currentRoute.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {/* Live Online Badge */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider hidden sm:inline">Real-time Online</span>
                </div>

                {/* User quick pill */}
                {username && (
                  <div className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-border/80 text-slate-700 dark:text-slate-200">
                    <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black uppercase">
                      {username.substring(0, 2)}
                    </div>
                    <span className="text-xs font-bold max-w-[100px] truncate">{username}</span>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-slate-300 dark:border-slate-700 font-bold uppercase text-slate-500">
                      {role}
                    </Badge>
                  </div>
                )}

                {/* About Application Trigger */}
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 rounded-xl hover:bg-primary/10 text-primary transition-colors"
                  onClick={() => setIsAboutOpen(true)}
                  title="Informasi Aplikasi"
                >
                  <Info className="h-4 w-4" />
                </Button>
              </div>
            </header>

            {/* Main Page Canvas with Smooth Transitions */}
            <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto animate-in fade-in duration-300">
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      )}

      {/* Modern About Application Dialog */}
      <Dialog open={isAboutOpen} onOpenChange={setIsAboutOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-none shadow-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900">
          <DialogHeader className="bg-gradient-to-r from-blue-700 to-indigo-800 p-6 text-white text-center shrink-0 relative overflow-hidden">
            <div className="w-16 h-16 rounded-2xl bg-white p-1.5 mx-auto mb-3 shadow-lg border border-white/20">
              <img src="/icons/icon-192x192.png" alt="MT Network Logo" className="w-full h-full object-contain" />
            </div>
            <DialogTitle className="text-xl font-black uppercase tracking-tight text-white">MTNET SYSTEM APLIKASI</DialogTitle>
            <DialogDescription className="text-blue-100 text-xs font-bold tracking-widest uppercase mt-0.5">
              Online Billing & Network Management
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <p className="text-xs md:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Selamat datang di <b>MTNET SYSTEM</b>. Aplikasi ini dirancang untuk mempermudah pemantauan pelanggan, penagihan, kwitansi resmi, pemasangan baru (PSB), dan respon gangguan teknisi secara terintegrasi.
                </p>
                <p className="text-xs text-slate-500 italic">
                  Versi 2.1.0 • PWA Ready • Fast Cloud Sync
                </p>
              </div>

              <Separator />

              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bantuan & Kontak Resmi</h4>
                <div className="grid grid-cols-1 gap-2.5">
                  <a 
                    href="mailto:mtnetworkmandirisolution@gmail.com" 
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 hover:border-primary transition-colors group"
                  >
                    <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[9px] font-bold text-slate-400 uppercase">Email Resmi</p>
                      <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">mtnetworkmandirisolution@gmail.com</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-primary transition-colors" />
                  </a>

                  <a 
                    href="https://wa.me/62817319885" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors group"
                  >
                    <div className="h-8 w-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-[9px] font-bold text-slate-400 uppercase">WhatsApp Customer Service</p>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">0817319885</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                  </a>
                </div>
              </div>

              <Separator />

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-center space-y-1">
                <p className="text-xs font-black text-primary uppercase">MT NETWORK MANDIRI SOLUTION</p>
                <p className="text-[10px] text-slate-500">Tanjungpinang, Kepulauan Riau</p>
                <p className="text-[10px] text-slate-500 font-mono">TDPSE: 016650.01/DJAI.PSE/12/2024</p>
              </div>

              <Button onClick={() => setIsAboutOpen(false)} className="w-full h-11 text-xs font-bold rounded-xl shadow-md">
                Tutup Informasi
              </Button>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
      <Toaster />
    </>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const savedSidebarColor = localStorage.getItem("sidebar_color") || "blue";

    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    document.documentElement.setAttribute("data-sidebar-color", savedSidebarColor);
  }, []);

  return (
    <html lang="id">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
        <meta name="theme-color" content="#004899" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="MTNET" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16x16.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <title>MTNET SYSTEM APLIKASI</title>
      </head>
      <body className="antialiased transition-colors duration-200 relative min-h-screen text-slate-900 dark:text-slate-100">
        <FirebaseClientProvider>
          <AuthProvider>
            <MainLayoutContent>
              {children}
            </MainLayoutContent>
          </AuthProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
