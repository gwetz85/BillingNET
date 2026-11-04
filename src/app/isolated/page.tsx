"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, updateDoc, addDoc, query, where } from "firebase/firestore"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  ShieldAlert, 
  CreditCard, 
  CheckCircle2, 
  UserX, 
  AlertTriangle, 
  Search, 
  Clock, 
  CheckCheck,
  MessageCircle,
  HelpCircle,
  Calendar,
  Layers
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"

export default function IsolatedPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  const [search, setSearch] = React.useState("");

  const now = new Date();
  const currentPeriod = now.toISOString().slice(0, 7);
  const currentDay = now.getDate();
  const isAfterCutoff = currentDay > 8;

  const customersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "customers"), where("status", "==", "active"));
  }, [db, user]);
  const { data: allCustomers, isLoading: customersLoading } = useCollection(customersQuery);

  const invoicesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "invoices"), where("billingPeriod", "==", currentPeriod));
  }, [db, currentPeriod, user]);
  const { data: currentPayments } = useCollection(invoicesQuery);

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  const isolatedCustomers = React.useMemo(() => {
    if (!isAfterCutoff || !allCustomers || !currentPayments) return [];
    return allCustomers.filter(customer => {
      const payment = currentPayments.find(p => p.customerId === customer.id);
      return !payment || payment.status !== 'paid';
    });
  }, [allCustomers, currentPayments, isAfterCutoff]);

  const filteredIsolated = React.useMemo(() => {
    if (!search) return isolatedCustomers;
    const s = search.toLowerCase();
    return isolatedCustomers.filter(c => 
      String(c?.name || '').toLowerCase().includes(s) || 
      String(c?.cid || '').toLowerCase().includes(s) ||
      String(c?.phone || '').includes(s)
    );
  }, [isolatedCustomers, search]);

  const formatWhatsAppNumber = (phone?: string | null) => {
    if (!phone) return "";
    let cleaned = String(phone).replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    return cleaned;
  };

  const handleQuickPay = async (customer: any) => {
    if (role !== 'admin') return;
    const pkg = packages?.find(p => p.id === customer.packageId);
    const existingPayment = currentPayments?.find(p => p.customerId === customer.id);

    try {
      if (existingPayment) {
        await updateDoc(doc(db, "invoices", existingPayment.id!), { 
          status: 'paid', 
          paymentDate: Date.now(),
          updatedAt: Date.now()
        });
      } else {
        await addDoc(collection(db, "invoices"), {
          customerId: customer.id,
          amount: pkg?.price || 0,
          billingPeriod: currentPeriod,
          status: 'paid',
          paymentDate: Date.now(),
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
      }
      toast({ 
        title: "Pelanggan Aktif Kembali", 
        description: `Layanan internet untuk ${customer.name} telah dipulihkan.` 
      });
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal memproses pembayaran" });
    }
  };

  const handleDeactivate = async (customer: any) => {
    if (role !== 'admin') return;
    if (confirm(`Nonaktifkan layanan pelanggan "${customer.name}" dan pindahkan ke User Nonaktif?`)) {
      try {
        await updateDoc(doc(db, "customers", customer.id), { 
          status: 'inactive', 
          deactivationDate: Date.now(),
          updatedAt: Date.now()
        });
        toast({ title: "Pelanggan Dinonaktifkan", description: "Data dipindahkan ke arsip nonaktif." });
      } catch (e) {
        toast({ variant: "destructive", title: "Gagal menonaktifkan" });
      }
    }
  };

  const handleWhatsApp = (customer: any) => {
    const pkg = packages?.find(p => p.id === customer.packageId);
    const message = `Halo Bapak/Ibu ${customer.name},\n\nKami menginformasikan bahwa per tanggal 8 ${now.toLocaleString('id-ID', { month: 'long' })}, koneksi internet MT Network Anda masuk masa isolasi dikarenakan tagihan belum tercatat lunas (${pkg ? `Paket ${pkg.name} - Rp ${pkg.price.toLocaleString('id-ID')}` : ''}).\n\nUntuk membuka kembali koneksi internet, silakan melakukan pembayaran dan konfirmasi kepada kasir kami.\n\nTerima kasih.`;
    window.open(`https://wa.me/${formatWhatsAppNumber(customer.phone)}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Header Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 p-6 md:p-8 text-white shadow-xl shadow-rose-950/10 border border-rose-900/40">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-rose-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-xs font-semibold backdrop-blur-md border border-rose-500/30 text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
              <span>Monitoring Akses & Isolir Otomatis</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Pelanggan Terisolir</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Daftar pelanggan aktif yang belum melunasi tagihan periode {currentPeriod} setelah batas tanggal jatuh tempo (Cut-off: Tanggal 8).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-right">
              <p className="text-[10px] uppercase font-bold text-slate-400">Status Sistem Hari Ini</p>
              <p className="text-sm font-black text-white flex items-center gap-1.5 justify-end">
                <Calendar className="h-4 w-4 text-rose-400" />
                Tanggal {currentDay} {now.toLocaleString('id-ID', { month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {!isAfterCutoff ? (
        <Card className="modern-card border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-8 text-center rounded-3xl">
          <div className="max-w-md mx-auto space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
              <Clock className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">Belum Memasuki Masa Isolasi</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Sistem cut-off isolasi otomatis dimulai setelah tanggal 8 setiap bulannya. Saat ini masih tanggal {currentDay}, pelanggan masih memiliki waktu pembayaran sampai jatuh tempo.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Warning Banner */}
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs text-rose-900 dark:text-rose-200">
              <p className="font-bold">Perhatian: {isolatedCustomers.length} pelanggan terdampak isolasi layanan</p>
              <p className="opacity-80">
                Klik tombol "Buka & Lunasi" untuk memulihkan koneksi setelah menerima pembayaran, atau hubungi pelanggan via WhatsApp.
              </p>
            </div>
          </div>

          {/* Search bar */}
          <div className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Cari nama, nomor CID, atau nomor WhatsApp..." 
                className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Table */}
          <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
            <ScrollArea className="w-full">
              <Table>
                <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Pelanggan</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Paket Langganan</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Status Akses</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right pr-6">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredIsolated.map((customer) => {
                    const pkg = packages?.find(p => p.id === customer.packageId);
                    return (
                      <TableRow key={customer.id} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                        <TableCell className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-sm shrink-0 border border-rose-100 dark:border-rose-900/50">
                              {customer.name?.charAt(0) || "U"}
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-bold text-sm text-slate-900 dark:text-white">{customer.name}</p>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                                <span>CID: {customer.cid || "N/A"}</span>
                                {customer.phone && (
                                  <>
                                    <span>•</span>
                                    <span className="font-mono">{customer.phone}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{pkg?.name || "Paket Standar"}</p>
                            <p className="text-[11px] font-black text-rose-600">Rp {(pkg?.price || 0).toLocaleString('id-ID')}</p>
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <Badge className="bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-800 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                            Terisolir
                          </Badge>
                        </TableCell>

                        <TableCell className="text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl hover:bg-emerald-50 text-emerald-600"
                              title="Hubungi via WhatsApp"
                              onClick={() => handleWhatsApp(customer)}
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>

                            {role === 'admin' && (
                              <>
                                <Button 
                                  size="sm" 
                                  className="h-8 px-3 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm"
                                  onClick={() => handleQuickPay(customer)}
                                >
                                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Buka & Lunasi
                                </Button>
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 rounded-xl hover:bg-rose-50 text-rose-500"
                                  title="Putus Layanan Permanen"
                                  onClick={() => handleDeactivate(customer)}
                                >
                                  <UserX className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {filteredIsolated.length === 0 && !customersLoading && (
                    <TableRow>
                      <TableCell colSpan={4} className="h-40 text-center">
                        <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                          <CheckCheck className="h-10 w-10 text-emerald-500 stroke-[1.5]" />
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Tidak Ada Pelanggan Terisolir</p>
                          <p className="text-xs text-slate-400">Seluruh pelanggan aktif telah menyelesaikan kewajiban tagihannya.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        </>
      )}
    </div>
  );
}
