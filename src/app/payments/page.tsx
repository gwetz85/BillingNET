"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, updateDoc, addDoc, query, orderBy, limit } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Plus, 
  CheckCircle2, 
  Sparkles, 
  MessageCircle, 
  Wallet, 
  Printer, 
  Undo2, 
  Copy, 
  Search, 
  Check, 
  CreditCard, 
  Clock, 
  CheckCheck,
  Send,
  FileText
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"
import dynamic from "next/dynamic"
const ReceiptDialog = dynamic(() => import("@/components/billing/receipt-dialog").then(m => m.ReceiptDialog), { ssr: false })
import { formatBillingPeriod } from "@/lib/format"

export default function PaymentsPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = React.useState(false);
  const [activePayment, setActivePayment] = React.useState<any | null>(null);
  const [reminderMessage, setReminderMessage] = React.useState("");
  const [reminderTone, setReminderTone] = React.useState<"ramah" | "formal" | "tegas">("ramah");
  const [copied, setCopied] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  // Receipt State
  const [isReceiptOpen, setIsReceiptOpen] = React.useState(false);
  const [activeInvoice, setActiveInvoice] = React.useState<any | null>(null);

  // Queries (fetch collection resiliently; sort client-side in memory to prevent missing index errors)
  const paymentsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "invoices"), orderBy("billingPeriod", "desc"), limit(600));
  }, [db, user]);
  const { data: paymentsRaw, isLoading: paymentsLoading } = useCollection(paymentsQuery);

  const payments = React.useMemo(() => {
    if (!paymentsRaw) return [];
    const getTs = (val: any) => {
      if (!val) return 0;
      if (typeof val === 'number') return val;
      if (typeof val === 'object' && val.seconds !== undefined) return val.seconds * 1000;
      const parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    return [...paymentsRaw].sort((a, b) => {
      const pA = String(a?.billingPeriod || '');
      const pB = String(b?.billingPeriod || '');
      if (pA && pB && pA !== pB) return pB.localeCompare(pA);
      return getTs(b?.createdAt || b?.updatedAt) - getTs(a?.createdAt || a?.updatedAt);
    });
  }, [paymentsRaw]);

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

  const customerMap = React.useMemo(() => {
    const map = new Map();
    if (customers && Array.isArray(customers)) {
      customers.forEach(c => {
        if (!c) return;
        if (c.id) map.set(c.id, c);
        if (c.cid) map.set(c.cid, c);
      });
    }
    return map;
  }, [customers]);

  const getCustomer = (id?: string) => {
    if (!id) return null;
    return customerMap.get(id);
  };

  const getCustomerName = (id?: string) => {
    if (!id) return "N/A";
    const c = customerMap.get(id);
    return String(c?.name || c?.nama || "Pelanggan");
  };

  const formatWhatsAppNumber = (phone?: string | null) => {
    if (!phone) return "";
    let cleaned = String(phone).replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    return cleaned;
  };

  const generateReminderText = (payment: any, tone: "ramah" | "formal" | "tegas") => {
    const customer = getCustomer(payment?.customerId);
    const name = String(customer?.name || customer?.nama || "Pelanggan");
    const cid = customer?.cid ? ` (CID: ${customer.cid})` : "";
    const amount = (Number(payment?.amount) || 0).toLocaleString('id-ID');
    const period = formatBillingPeriod(payment?.billingPeriod || "");

    if (tone === "formal") {
      return `Kepada Yth. Bapak/Ibu ${name}${cid},\n\nBersama ini kami dari MT Network Mandiri Solution menyampaikan rincian tagihan internet periode *${period}* sebesar *Rp ${amount}* dengan status belum lunas.\n\nMohon untuk menyelesaikan pembayaran sebelum batas jatuh tempo atau konfirmasi bukti transfer jika sudah melakukan pembayaran.\n\nTerima kasih atas kerja samanya.\n*MT Network Mandiri Solution*`;
    }

    if (tone === "tegas") {
      return `*PEMBERITAHUAN JATUH TEMPO - MT NETWORK*\n\nYth. Bapak/Ibu ${name}${cid},\n\nTagihan internet Anda untuk periode *${period}* sebesar *Rp ${amount}* telah melewati batas jatuh tempo pembayaran.\n\nMohon untuk segera melakukan penyelesaian tagihan hari ini guna menghindari penghentian koneksi (isolir sistem) otomatis.\n\nTerima kasih.\n*MT Network Mandiri Solution*`;
    }

    // Default: Ramah
    return `Halo Bapak/Ibu ${name},\n\nSalam hangat dari MT Network Mandiri Solution. Kami menginformasikan pengingat ramah bahwa tagihan internet Anda periode *${period}* sebesar *Rp ${amount}* saat ini belum tercatat lunas.\n\nMohon untuk melakukan penyelesaian sebelum tanggal cut-off (tanggal 8) agar koneksi internet tetap lancar tanpa hambatan.\n\nTerima kasih atas kepercayaannya.\n*MT Network Mandiri Solution*`;
  };

  const handleOpenReminder = (payment: any) => {
    setActivePayment(payment);
    const msg = generateReminderText(payment, reminderTone);
    setReminderMessage(msg);
    setCopied(false);
    setReminderDialogOpen(true);
  };

  const handleChangeTone = (tone: "ramah" | "formal" | "tegas") => {
    setReminderTone(tone);
    if (activePayment) {
      setReminderMessage(generateReminderText(activePayment, tone));
    }
  };

  const handleWhatsAppDirect = (payment: any) => {
    const customer = getCustomer(payment?.customerId);
    if (!customer) {
      toast({ variant: "destructive", title: "Data pelanggan tidak ditemukan" });
      return;
    }
    const message = generateReminderText(payment, "ramah");
    const phone = formatWhatsAppNumber(customer.phone);
    if (!phone) {
      toast({ variant: "destructive", title: "Nomor WhatsApp pelanggan belum terdaftar" });
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (role !== 'admin') return;
    const formData = new FormData(e.currentTarget);
    const customerId = formData.get("customerId") as string;
    const customer = getCustomer(customerId);
    const pkg = packages?.find(p => p.id === customer?.packageId);
    
    if (!pkg) {
      toast({ variant: "destructive", title: "Gagal membuat tagihan", description: "Paket langganan pelanggan tidak ditemukan." });
      return;
    }

    const data = {
      customerId,
      amount: pkg.price || 0,
      billingPeriod: (formData.get("billingPeriod") as string) || new Date().toISOString().slice(0, 7),
      status: (formData.get("status") as string) || "pending",
      paymentDate: formData.get("status") === 'paid' ? Date.now() : null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    try {
      await addDoc(collection(db, "invoices"), data);
      toast({ title: "Tagihan Diterbitkan", description: "Invoice baru telah berhasil disimpan di sistem." });
      setIsDialogOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal menyimpan tagihan" });
    }
  };

  const updateStatus = async (id: string, status: string) => {
    if (role !== 'admin' || !id) return;
    try {
      await updateDoc(doc(db, "invoices", id), { 
        status, 
        paymentDate: status === 'paid' ? Date.now() : null,
        updatedAt: Date.now()
      });
      toast({ title: status === 'paid' ? "Status: Lunas" : "Status Tagihan Diperbarui" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Gagal memperbarui status", description: e?.message });
    }
  };

  const openReceipt = (invoice: any) => {
    setActiveInvoice(invoice);
    setIsReceiptOpen(true);
  };

  const stats = React.useMemo(() => {
    if (!payments || !Array.isArray(payments)) return { total: 0, pending: 0, paid: 0, totalAmount: 0 };
    return {
      total: payments.length,
      pending: payments.filter(p => p?.status === 'pending').length,
      paid: payments.filter(p => p?.status === 'paid').length,
      totalAmount: payments.reduce((acc, curr) => acc + (Number(curr?.amount) || 0), 0)
    };
  }, [payments]);

  const filteredPayments = React.useMemo(() => {
    if (!payments || !Array.isArray(payments)) return [];
    let list = payments;
    if (statusFilter !== "all") {
      list = list.filter(p => p?.status === statusFilter);
    }
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(p => {
        if (!p) return false;
        const c = getCustomer(p.customerId);
        return String(c?.name || '').toLowerCase().includes(s) || 
               String(p?.billingPeriod || '').toLowerCase().includes(s) ||
               String(c?.cid || '').toLowerCase().includes(s) ||
               String(c?.phone || '').includes(s);
      });
    }
    return list;
  }, [payments, statusFilter, search, customerMap]);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <Wallet className="h-3.5 w-3.5 text-primary-400" />
              <span>Pencatatan Keuangan & Kasir</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Tagihan & Pembayaran</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Pencatatan pembayaran, pembuatan pesan pengingat WhatsApp cerdas, cetak kwitansi resmi, dan verifikasi pelunasan pelanggan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button 
              variant="outline"
              onClick={() => {
                setActiveInvoice(filteredPayments);
                setIsReceiptOpen(true);
              }}
              className="h-11 px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md font-semibold text-sm transition-all"
              disabled={!filteredPayments || filteredPayments.length === 0}
            >
              <Printer className="mr-2 h-4 w-4 text-primary-300" /> Cetak Kwitansi ({filteredPayments.length})
            </Button>

            {role === 'admin' && (
              <Button 
                onClick={() => setIsDialogOpen(true)}
                className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus className="mr-2 h-4 w-4" /> Terbitkan Tagihan Manual
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        {[
          { label: "Total Transaksi", value: stats.total, sub: `Akumulasi: Rp ${stats.totalAmount.toLocaleString('id-ID')}`, icon: CreditCard, color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900/40" },
          { label: "Menunggu Pelunasan", value: stats.pending, sub: "Belum masuk kas kasir", icon: Clock, color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/40" },
          { label: "Selesai Lunas", value: stats.paid, sub: "Dana telah diverifikasi", icon: CheckCheck, color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/40" },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <Card key={idx} className={cn("stat-card border", item.color)}>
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
            placeholder="Cari nama pelanggan, periode (2026-11), CID, atau nomor HP..." 
            className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-x-auto">
          {[
            { id: "all", label: "Semua" },
            { id: "pending", label: "Menunggu" },
            { id: "paid", label: "Lunas" },
            { id: "overdue", label: "Terlambat" },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                statusFilter === f.id 
                  ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm" 
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dialog: Terbitkan Tagihan Manual */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-black">Terbitkan Tagihan Manual</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Buat invoice untuk pelanggan sesuai paket langganan aktif.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Pilih Pelanggan</Label>
              <Select name="customerId" required>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="Pilih Pelanggan" />
                </SelectTrigger>
                <SelectContent className="max-h-60 rounded-xl">
                  {customers?.filter(c => c && c.id && String(c.id).trim() !== "").map(c => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name || c.nama || 'Pelanggan'} ({c.cid || c.phone || 'Tanpa CID'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Periode (YYYY-MM)</Label>
                <Input 
                  name="billingPeriod" 
                  placeholder="2026-11" 
                  defaultValue={new Date().toISOString().slice(0, 7)}
                  className="h-11 rounded-xl font-mono text-xs" 
                  required 
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Status Awal</Label>
                <Select name="status" defaultValue="pending">
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="pending">Menunggu</SelectItem>
                    <SelectItem value="paid">Langsung Lunas</SelectItem>
                    <SelectItem value="overdue">Terlambat</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsDialogOpen(false)}
                className="rounded-xl h-11"
              >
                Batal
              </Button>
              <Button 
                type="submit" 
                className="bg-primary-600 hover:bg-primary-700 text-white rounded-xl h-11 px-6 font-bold"
              >
                Simpan & Terbitkan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Main Table Card */}
      <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <TableRow className="hover:bg-transparent">
                <TableHead className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Pelanggan</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Periode</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right">Jumlah</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Status</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right pr-6">Aksi & Kwitansi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments?.map((payment, idx) => {
                if (!payment) return null;
                const customer = getCustomer(payment.customerId);
                const customerName = getCustomerName(payment.customerId);
                const amount = Number(payment?.amount) || 0;

                return (
                  <TableRow key={payment.id || idx} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                    <TableCell className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-sm shrink-0 border border-primary-100 dark:border-primary-900/50">
                          {(customerName || "P").charAt(0).toUpperCase()}
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {customerName}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium">
                            <span className="font-mono">CID: {customer?.cid || String(payment.customerId || "").substring(0, 6)}</span>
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
                        {payment?.billingPeriod || "-"}
                      </span>
                    </TableCell>

                    <TableCell className="text-right font-black text-slate-900 dark:text-white text-sm">
                      Rp {amount.toLocaleString('id-ID')}
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge className={cn(
                        "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                        payment.status === 'paid' 
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60' 
                          : payment.status === 'overdue' 
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/60' 
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
                      )}>
                        {payment.status === 'paid' ? 'Lunas' : payment.status === 'overdue' ? 'Terlambat' : 'Menunggu'}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {role === 'admin' && payment.status !== 'paid' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 px-3 rounded-xl font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 transition-all cursor-pointer"
                              onClick={() => updateStatus(payment.id!, 'paid')}
                            >
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Lunas
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl hover:bg-emerald-50 text-emerald-600 cursor-pointer"
                              title="Kirim WhatsApp Langsung"
                              onClick={() => handleWhatsAppDirect(payment)}
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl hover:bg-primary-50 text-primary-600 cursor-pointer"
                              title="Buat Pesan Pengingat Otomatis"
                              onClick={() => handleOpenReminder(payment)}
                            >
                              <Sparkles className="h-4 w-4" />
                            </Button>
                          </>
                        )}

                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className={cn(
                            "h-8 px-3 rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer",
                            payment.status === 'paid' 
                              ? "bg-primary-600 hover:bg-primary-700 text-white" 
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                          )}
                          onClick={() => openReceipt(payment)}
                        >
                          <Printer className="mr-1 h-3.5 w-3.5" /> {payment.status === 'paid' ? 'Kwitansi' : 'Tagihan'}
                        </Button>

                        {role === 'admin' && payment.status === 'paid' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-xl hover:bg-rose-50 text-rose-500 cursor-pointer"
                            title="Batalkan Status Lunas"
                            onClick={() => updateStatus(payment.id!, 'pending')}
                          >
                            <Undo2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {filteredPayments?.length === 0 && !paymentsLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <Wallet className="h-10 w-10 stroke-[1.5] opacity-50" />
                      <p className="text-sm font-bold">Tidak Ada Transaksi Pembayaran</p>
                      <p className="text-xs text-slate-400">Coba ubah filter status atau kata kunci pencarian</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {paymentsLoading && (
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
      </Card>

      {/* WhatsApp Reminder Dialog */}
      <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <div className="h-10 w-10 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 flex items-center justify-center mb-1">
              <Sparkles className="h-5 w-5" />
            </div>
            <DialogTitle className="text-xl font-black">Asisten Pengingat WhatsApp</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Pilih gaya bahasa pesan pengingat yang diinginkan, sesuaikan isi bila diperlukan.
            </DialogDescription>
          </DialogHeader>

          {/* Tone Selector Pills */}
          <div className="space-y-2 pt-1">
            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Pilih Gaya Pesan:</Label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "ramah", label: "Ramah & Santun" },
                { id: "formal", label: "Resmi & Formal" },
                { id: "tegas", label: "Jatuh Tempo" }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleChangeTone(t.id as any)}
                  className={cn(
                    "py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer",
                    reminderTone === t.id
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="py-2 space-y-2">
            <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Pratinjau & Edit Pesan:</Label>
            <Textarea
              rows={6}
              value={reminderMessage}
              onChange={(e) => setReminderMessage(e.target.value)}
              className="rounded-2xl text-xs leading-relaxed font-sans bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button 
              type="button"
              variant="outline" 
              onClick={() => {
                navigator.clipboard.writeText(reminderMessage);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                toast({ title: "Pesan Berhasil Disalin" });
              }}
              disabled={!reminderMessage}
              className="rounded-xl h-11 text-xs font-bold flex-1 cursor-pointer"
            >
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {copied ? "Tersalin!" : "Salin Pesan"}
            </Button>

            <Button 
              type="button"
              onClick={() => {
                const customer = getCustomer(activePayment?.customerId);
                const phone = formatWhatsAppNumber(customer?.phone);
                if (phone && reminderMessage) {
                  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(reminderMessage)}`, '_blank');
                } else {
                  toast({ variant: "destructive", title: "Nomor WhatsApp pelanggan belum tersedia" });
                }
              }}
              disabled={!reminderMessage}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-11 text-xs font-bold flex-1 cursor-pointer"
            >
              <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Kirim WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Kwitansi Modal */}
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
