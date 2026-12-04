"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, updateDoc, addDoc, query, orderBy, getDocs, where, limit } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  FileText, 
  Printer, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  RefreshCw, 
  Undo2, 
  MessageCircle, 
  Clock,
  CheckCheck,
  TrendingUp,
  CreditCard,
  User
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/hooks/use-auth"
import dynamic from "next/dynamic"
const ReceiptDialog = dynamic(() => import("@/components/billing/receipt-dialog").then(m => m.ReceiptDialog), { ssr: false })
import { cn } from "@/lib/utils"

export default function BillingPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  
  const [search, setSearch] = React.useState("");
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  
  // Receipt State
  const [isReceiptOpen, setIsReceiptOpen] = React.useState(false);
  const [activeInvoice, setActiveInvoice] = React.useState<any | null>(null);

  const [limitCount, setLimitCount] = React.useState(50);

  // Queries
  const invoicesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "invoices"), orderBy("billingPeriod", "desc"), limit(600));
  }, [db, user]);
  const { data: invoicesRaw, isLoading: invoicesLoading } = useCollection(invoicesQuery);

  const invoices = React.useMemo(() => {
    if (!invoicesRaw) return [];
    return [...invoicesRaw].sort((a, b) => {
      const pA = String(a?.billingPeriod || '');
      const pB = String(b?.billingPeriod || '');
      if (pA && pB && pA !== pB) return pB.localeCompare(pA);
      const tA = Number(a?.createdAt || a?.updatedAt || 0);
      const tB = Number(b?.createdAt || b?.updatedAt || 0);
      return tB - tA;
    });
  }, [invoicesRaw]);

  const customersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "customers");
  }, [db, user]);
  const { data: customers } = useCollection(customersQuery);

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  // Efficient Customer Lookup Map
  const customerMap = React.useMemo(() => {
    const map = new Map();
    if (customers && Array.isArray(customers)) {
      customers.forEach(c => {
        if (c && c.id) map.set(c.id, c);
        if (c && c.cid) map.set(c.cid, c);
      });
    }
    return map;
  }, [customers]);

  const stats = React.useMemo(() => {
    if (!invoices || !Array.isArray(invoices)) return { total: 0, pending: 0, paid: 0, overdue: 0, totalAmount: 0 };
    
    return {
      total: invoices.length,
      pending: invoices.filter(i => i?.status === 'pending').length,
      paid: invoices.filter(i => i?.status === 'paid').length,
      overdue: invoices.filter(i => i?.status === 'overdue').length,
      totalAmount: invoices.reduce((acc, curr) => acc + (Number(curr?.amount) || 0), 0)
    };
  }, [invoices]);

  const filteredInvoices = React.useMemo(() => {
    if (!invoices) return [];
    let filtered = invoices;

    if (statusFilter !== "all") {
      filtered = filtered.filter(inv => inv.status === statusFilter);
    }

    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(inv => {
        if (!inv) return false;
        const customer = customerMap.get(inv.customerId);
        return String(customer?.name || '').toLowerCase().includes(s) || 
               String(inv?.billingPeriod || '').toLowerCase().includes(s) ||
               String(customer?.cid || '').toLowerCase().includes(s) ||
               String(customer?.phone || '').includes(s);
      });
    }

    return filtered;
  }, [invoices, customerMap, search, statusFilter]);

  const handleGenerateMonthlyBills = async () => {
    if (role !== 'admin') return;
    
    const now = new Date();
    const currentPeriod = now.toISOString().slice(0, 7); // YYYY-MM
    
    if (!confirm(`Terbitkan tagihan baru untuk periode ${currentPeriod}?`)) return;
    
    setIsGenerating(true);
    try {
      const activeCustomers = customers?.filter(c => c.status === 'active') || [];
      const existingInvoicesSnapshot = await getDocs(
        query(collection(db, "invoices"), where("billingPeriod", "==", currentPeriod))
      );
      const existingCustomerIds = new Set(existingInvoicesSnapshot.docs.map(doc => doc.data().customerId));
      
      let createdCount = 0;
      for (const customer of activeCustomers) {
        if (!existingCustomerIds.has(customer.id)) {
          const pkg = packages?.find(p => p.id === customer.packageId);
          if (pkg) {
            await addDoc(collection(db, "invoices"), {
              customerId: customer.id,
              amount: pkg.price,
              billingPeriod: currentPeriod,
              status: 'pending',
              paymentDate: null,
              createdAt: Date.now(),
              updatedAt: Date.now()
            });
            createdCount++;
          }
        }
      }
      
      toast({ 
        title: "Pembuatan Tagihan Selesai", 
        description: `${createdCount} tagihan baru berhasil diterbitkan untuk periode ${currentPeriod}.` 
      });
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Gagal menerbitkan tagihan" });
    } finally {
      setIsGenerating(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    if (role !== 'admin') return;
    try {
      await updateDoc(doc(db, "invoices", id), { 
        status, 
        paymentDate: status === 'paid' ? Date.now() : null,
        updatedAt: Date.now()
      });
      toast({ 
        title: status === 'paid' ? "Tagihan Ditandai Lunas" : "Status Tagihan Diperbarui",
        description: "Data sinkron dengan cloud database."
      });
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal update status" });
    }
  };

  const openReceipt = (invoice: any) => {
    setActiveInvoice(invoice);
    setIsReceiptOpen(true);
  };

  const getCustomerName = (id?: string) => {
    if (!id) return "N/A";
    const c = customerMap.get(id);
    return String(c?.name || c?.nama || "Pelanggan");
  };
  const getCustomer = (id?: string) => {
    if (!id) return null;
    return customerMap.get(id);
  };

  const formatWhatsAppNumber = (phone?: string | null) => {
    if (!phone) return "";
    let cleaned = String(phone).replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    return cleaned;
  };

  const handleWhatsAppReminder = (invoice: any) => {
    const customer = getCustomer(invoice.customerId);
    if (!customer) return;
    const message = `Halo Bapak/Ibu ${customer.name},\n\nKami dari MT Network menginformasikan tagihan internet Anda untuk periode *${invoice.billingPeriod}* sebesar *Rp ${(invoice.amount || 0).toLocaleString('id-ID')}* saat ini belum lunas.\n\nMohon untuk segera melakukan pembayaran sebelum tanggal cut-off (tanggal 10) untuk menghindari pemutusan isolasi sistem otomatis.\n\nTerima kasih atas kerja samanya.\n*MT Network Mandiri Solution*`;
    window.open(`https://wa.me/${formatWhatsAppNumber(customer.phone)}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Header Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <FileText className="h-3.5 w-3.5 text-primary-400" />
              <span>Manajemen Keuangan & Invoice</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Daftar Tagihan Pelanggan</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Kelola cetak invoice, konfirmasi pelunasan, terbitkan tagihan bulanan otomatis, dan kirimkan reminder WhatsApp langsung.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button 
              variant="outline"
              onClick={() => {
                setActiveInvoice(filteredInvoices);
                setIsReceiptOpen(true);
              }}
              className="h-11 px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md font-semibold text-sm transition-all"
              disabled={!filteredInvoices || filteredInvoices.length === 0}
            >
              <Printer className="mr-2 h-4 w-4 text-primary-300" /> Cetak Semua ({filteredInvoices.length})
            </Button>
            
            {role === 'admin' && (
              <Button 
                onClick={handleGenerateMonthlyBills} 
                disabled={isGenerating}
                className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                {isGenerating ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Terbitkan Tagihan Bulanan
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[
          { 
            label: "Total Tagihan", 
            value: stats.total, 
            sub: `Total: Rp ${stats.totalAmount.toLocaleString('id-ID')}`,
            icon: CreditCard, 
            bg: "bg-blue-50/80 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/40" 
          },
          { 
            label: "Menunggu Bayar", 
            value: stats.pending, 
            sub: "Perlu ditagih / reminder",
            icon: Clock, 
            bg: "bg-amber-50/80 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/40" 
          },
          { 
            label: "Sudah Lunas", 
            value: stats.paid, 
            sub: "Kwitansi siap cetak",
            icon: CheckCheck, 
            bg: "bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40" 
          },
          { 
            label: "Terlambat / Overdue", 
            value: stats.overdue, 
            sub: "Masuk kriteria isolir",
            icon: AlertCircle, 
            bg: "bg-rose-50/80 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/40" 
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <Card key={idx} className={cn("stat-card border", item.bg)}>
              <CardContent className="p-4 md:p-5 flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-80">{item.label}</p>
                  <p className="text-2xl md:text-3xl font-black">{item.value}</p>
                  <p className="text-[11px] font-medium opacity-75">{item.sub}</p>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-white dark:bg-slate-900/60 shadow-sm flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Control Bar: Search + Filter Pills */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Cari nama, CID, periode (2026-11), atau No. HP..." 
            className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
          {[
            { id: "all", label: "Semua", count: stats.total },
            { id: "pending", label: "Menunggu", count: stats.pending },
            { id: "paid", label: "Lunas", count: stats.paid },
            { id: "overdue", label: "Terlambat", count: stats.overdue },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5",
                statusFilter === f.id 
                  ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm" 
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <span>{f.label}</span>
              <span className={cn(
                "text-[10px] px-1.5 py-0.2 rounded-full",
                statusFilter === f.id ? "bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300" : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-400"
              )}>
                {f.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Table Card */}
      <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <TableRow className="hover:bg-transparent">
                <TableHead className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Pelanggan</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Periode</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right">Nominal</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Status</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right pr-6">Aksi & Kwitansi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices?.map((inv, idx) => {
                if (!inv) return null;
                const customer = getCustomer(inv.customerId);
                return (
                  <TableRow key={inv.id || idx} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                    <TableCell className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-sm shrink-0 border border-primary-100 dark:border-primary-900/50">
                          {getCustomerName(inv.customerId).charAt(0) || "U"}
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {getCustomerName(inv.customerId)}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                            <span>CID: {customer?.cid || String(inv.customerId || "").substring(0, 6)}</span>
                            {customer?.phone && (
                              <>
                                <span>•</span>
                                <span className="font-mono">{customer.phone}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-center font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
                        {inv.billingPeriod}
                      </span>
                    </TableCell>

                    <TableCell className="text-right font-black text-slate-900 dark:text-white text-sm">
                      Rp {(inv.amount || 0).toLocaleString('id-ID')}
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                        inv.status === 'paid' 
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60' 
                          : inv.status === 'overdue' 
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/60' 
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
                      )}>
                        {inv.status === 'paid' ? 'Lunas' : inv.status === 'overdue' ? 'Terlambat' : 'Menunggu'}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {inv.status !== 'paid' && role === 'admin' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 px-3 rounded-xl font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 transition-all"
                              onClick={() => updateStatus(inv.id!, 'paid')}
                            >
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Lunas
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl hover:bg-emerald-50 text-emerald-600"
                              title="Kirim Pengingat WhatsApp"
                              onClick={() => handleWhatsAppReminder(inv)}
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className={cn(
                            "h-8 px-3 rounded-xl font-bold text-xs transition-all shadow-sm",
                            inv.status === 'paid' 
                              ? "bg-primary-600 hover:bg-primary-700 text-white" 
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                          )}
                          onClick={() => openReceipt(inv)}
                        >
                          <Printer className="mr-1 h-3.5 w-3.5" /> {inv.status === 'paid' ? 'Cetak Kwitansi' : 'Cetak Tagihan'}
                        </Button>

                        {inv.status === 'paid' && role === 'admin' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-xl hover:bg-rose-50 text-rose-500"
                            title="Batalkan Pelunasan"
                            onClick={() => updateStatus(inv.id!, 'pending')}
                          >
                            <Undo2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              
              {filteredInvoices?.length === 0 && !invoicesLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <FileText className="h-10 w-10 stroke-[1.5] opacity-50" />
                      <p className="text-sm font-bold">Tidak Ada Tagihan Ditemukan</p>
                      <p className="text-xs text-slate-400">Coba ubah kata kunci pencarian atau filter status</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {invoicesLoading && (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="animate-pulse">
                    <TableCell className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                        <div className="space-y-2">
                          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                          <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/60 rounded" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><div className="h-5 w-20 bg-slate-200 dark:bg-slate-800 rounded mx-auto" /></TableCell>
                    <TableCell><div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded ml-auto" /></TableCell>
                    <TableCell><div className="h-5 w-16 bg-slate-200 dark:bg-slate-800 rounded mx-auto" /></TableCell>
                    <TableCell><div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded ml-auto" /></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
        
        {!search && (invoices?.length || 0) >= limitCount && (
          <div className="p-4 bg-slate-50/50 dark:bg-slate-800/40 border-t border-slate-200/80 dark:border-slate-800 flex justify-center">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setLimitCount(prev => prev + 50)}
              className="rounded-xl border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-primary-50 dark:hover:bg-primary-950/40 text-primary-600 dark:text-primary-400"
            >
              <RefreshCw className="mr-2 h-3.5 w-3.5" /> Muat Lebih Banyak (Saat ini {invoices?.length})
            </Button>
          </div>
        )}
      </Card>

      <ReceiptDialog 
        isOpen={isReceiptOpen}
        onOpenChange={setIsReceiptOpen}
        invoice={activeInvoice}
        customer={(id: string) => getCustomer(id)}
        packageName={(id: string) => {
          const c = getCustomer(id);
          return packages?.find(p => p.id === c?.packageId)?.name || 'N/A';
        }}
      />
    </div>
  );
}
