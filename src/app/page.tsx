"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, query, where, limit, orderBy } from "firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  Users, 
  Package, 
  CreditCard, 
  ShieldAlert, 
  Clock, 
  Server, 
  ArrowUpRight, 
  PlusCircle, 
  FileText, 
  AlertCircle, 
  Activity, 
  Wifi, 
  CheckCircle2, 
  ChevronRight,
  TrendingUp,
  Sparkles
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { Separator } from "@/components/ui/separator"
import Link from "next/link"
import { formatRupiah, formatBillingPeriod } from "@/lib/format"

function LiveDigitalClock() {
  const [time, setTime] = React.useState<{ time: string; date: string } | null>(null);

  React.useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime({
        time: format(now, "HH:mm:ss", { locale: localeId }),
        date: format(now, "EEEE, dd MMMM yyyy", { locale: localeId })
      });
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!time) {
    return <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-0.5">
      <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight tabular-nums text-primary dark:text-blue-400">
        {time.time}
      </div>
      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        {time.date}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const db = useFirestore();
  const { user } = useUser();
  const now = new Date();
  const currentPeriod = now.toISOString().slice(0, 7);
  const currentDay = now.getDate();

  // Queries
  const customersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "customers"), limit(1000));
  }, [db, user]);
  const { data: customers } = useCollection(customersQuery);

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  const invoicesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(db, "invoices"), 
      where("billingPeriod", "==", currentPeriod),
      limit(1000)
    );
  }, [db, currentPeriod, user]);
  const { data: invoices } = useCollection(invoicesQuery);

  // Issues Query for tickets count
  const issuesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "issues"), limit(100));
  }, [db, user]);
  const { data: issues } = useCollection(issuesQuery);

  // Stats calculation
  const stats = React.useMemo(() => {
    if (!customers || !invoices) return null;

    const invoiceMap = new Map();
    invoices.forEach(inv => invoiceMap.set(inv.customerId, inv));

    const active = customers.filter(c => c.status === 'active');
    const passive = customers.filter(c => c.status === 'passive');
    const inactive = customers.filter(c => c.status === 'inactive');

    const isolated = currentDay > 8 ? active.filter(c => {
      const inv = invoiceMap.get(c.id);
      return !inv || inv.status !== 'paid';
    }).length : 0;

    const paidInvoices = invoices.filter(i => i.status === 'paid');
    const pendingInvoices = invoices.filter(i => i.status !== 'paid');

    const totalCollected = paidInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const totalPendingAmount = pendingInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

    const pendingIssues = issues?.filter(i => i.status !== 'completed' && i.status !== 'selesai')?.length || 0;

    return {
      total: customers.length,
      active: active.length,
      passive: passive.length,
      inactive: inactive.length,
      packages: packages?.length || 0,
      paidCount: paidInvoices.length,
      pendingCount: pendingInvoices.length,
      totalCollected,
      totalPendingAmount,
      isolated,
      pendingIssues,
    };
  }, [customers, invoices, packages, issues, currentDay]);

  const chartData = React.useMemo(() => {
    if (!stats) return [];
    return [
      { name: "Pelanggan Aktif", value: stats.active, color: "#0052cc" },
      { name: "Pelanggan Pasif", value: stats.passive, color: "#f58220" },
      { name: "Pelanggan Non-Aktif", value: stats.inactive, color: "#94a3b8" },
    ];
  }, [stats]);

  if (!stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Memuat Data Dasbor...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-300">
      {/* ================= HERO & QUICK ACTIONS ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-bold uppercase tracking-wider text-blue-200">
              <Sparkles className="h-3 w-3 text-accent" />
              Sistem Manajemen Real-time MTNET
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
              Selamat Datang di Portal Operasional
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
              Pantau seluruh aktivitas jaringan, tagihan bulanan periode {formatBillingPeriod(currentPeriod)}, dan layanan pelanggan secara terintegrasi.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild size="sm" className="h-10 px-4 rounded-xl font-bold bg-white text-blue-900 hover:bg-blue-50 shadow-md">
              <Link href="/customers">
                <Users className="h-4 w-4 mr-1.5 text-blue-600" /> Pelanggan
              </Link>
            </Button>
            <Button asChild size="sm" className="h-10 px-4 rounded-xl font-bold bg-accent text-white hover:bg-accent/90 shadow-md">
              <Link href="/billing">
                <FileText className="h-4 w-4 mr-1.5" /> Tagihan ({stats.pendingCount})
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="h-10 px-4 rounded-xl font-bold bg-white/10 border-white/20 text-white hover:bg-white/20">
              <Link href="/issues">
                <AlertCircle className="h-4 w-4 mr-1.5 text-rose-300" /> Gangguan
              </Link>
            </Button>
          </div>
        </div>

        {/* Ambient background glow decoration */}
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
      </div>

      {/* ================= 4 PRIMARY STAT CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Pelanggan */}
        <div className="stat-card group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Pelanggan
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
            {stats.total}
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
            <span className="text-emerald-600 font-bold">{stats.active} Aktif</span>
            <span>•</span>
            <span className="text-amber-600 font-bold">{stats.passive} Pasif</span>
          </div>
        </div>

        {/* Tagihan Pending */}
        <div className="stat-card group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tagihan Pending
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
            {stats.pendingCount}
          </div>
          <div className="mt-2 text-[11px] font-semibold text-amber-700 dark:text-amber-400 truncate">
            {formatRupiah(stats.totalPendingAmount)}
          </div>
        </div>

        {/* User Terisolir */}
        <div className="stat-card group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              User Terisolir
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
            {stats.isolated}
          </div>
          <div className="mt-2 text-[11px] font-semibold text-rose-600">
            {currentDay > 8 ? "Batas bayar terlampaui" : "Belum jatuh tempo isolir"}
          </div>
        </div>

        {/* Laporan Gangguan */}
        <div className="stat-card group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tiket Gangguan
            </span>
            <div className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <AlertCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
            {stats.pendingIssues}
          </div>
          <div className="mt-2 text-[11px] font-semibold text-slate-500">
            {stats.packages} Pilihan Paket Internet
          </div>
        </div>
      </div>

      {/* ================= CHARTS & SYSTEM STATUS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Status Breakdown Chart */}
        <div className="modern-card p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                Komposisi Pelanggan
              </h3>
              <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider">
                Total {stats.total} User
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Perbandingan pelanggan aktif, pasif sementara, dan nonaktif
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-6 my-4">
            {/* Donut Chart */}
            <div className="h-[200px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: any, name: any) => [`${value} Pelanggan`, name]}
                    contentStyle={{ 
                      borderRadius: '12px', 
                      backgroundColor: '#0f172a', 
                      color: '#ffffff', 
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: 'bold'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Custom Legend */}
            <div className="space-y-3">
              {chartData.map((item) => (
                <div key={item.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{item.name}</span>
                  </div>
                  <span className="text-xs font-black text-slate-900 dark:text-white tabular-nums">
                    {item.value} ({stats.total > 0 ? Math.round((item.value / stats.total) * 100) : 0}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Revenue Mini Bar */}
          <div className="pt-4 border-t border-border/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-bold text-slate-600 dark:text-slate-300">Progres Pembayaran Bulan Ini</span>
              <span className="font-black text-primary">
                {stats.paidCount} / {stats.paidCount + stats.pendingCount} Lunas
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500" 
                style={{ 
                  width: `${(stats.paidCount + stats.pendingCount) > 0 
                    ? Math.round((stats.paidCount / (stats.paidCount + stats.pendingCount)) * 100) 
                    : 0}%` 
                }}
              />
            </div>
          </div>
        </div>

        {/* Server & System Specs Card */}
        <div className="modern-card p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <Server className="h-4 w-4 text-primary" /> Info Server & Sistem
              </h3>
              <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 text-[9px] px-2 font-bold">
                ONLINE
              </Badge>
            </div>
            <p className="text-xs text-slate-500">Status sinkronisasi cloud real-time</p>
          </div>

          {/* Clock Container */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
            <LiveDigitalClock />
          </div>

          {/* System Specs List */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 font-medium">Batas Pembayaran:</span>
              <Badge className="bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-[10px] font-black">
                Tanggal 8 Tiap Bulan
              </Badge>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 font-medium">Periode Aktif:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200 uppercase">
                {formatBillingPeriod(currentPeriod)}
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 font-medium">Database Host:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                Firebase Firestore Cloud
              </span>
            </div>
          </div>

          <Button asChild variant="outline" className="w-full h-10 rounded-xl font-bold text-xs border-slate-200 dark:border-slate-800 hover:bg-slate-50">
            <Link href="/technician" className="flex items-center justify-center gap-1.5">
              Buka Gateway Teknisi <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
