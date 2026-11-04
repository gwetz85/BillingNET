"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, addDoc, query, orderBy } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  MessageCircle, 
  Wallet, 
  Printer, 
  Undo2, 
  Loader2, 
  Copy, 
  Search,
  Check,
  CreditCard,
  Clock,
  CheckCheck
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { generatePaymentReminder } from "@/ai/flows/generate-payment-reminder"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"

export default function PaymentsPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = React.useState(false);
  const [activePayment, setActivePayment] = React.useState<any | null>(null);
  const [reminderMessage, setReminderMessage] = React.useState("");
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const paymentsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "invoices"), orderBy("billingPeriod", "desc"));
  }, [db, user]);
  const { data: payments, isLoading: paymentsLoading } = useCollection(paymentsQuery);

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
        if (c && c.id) map.set(c.id, c);
        if (c && c.cid) map.set(c.cid, c);
      });
    }
    return map;
  }, [customers]);

  const getCustomerName = (id: string) => customerMap.get(id)?.name || "N/A";
  const getCustomer = (id: string) => customerMap.get(id);

  const formatWhatsAppNumber = (phone: string) => {
    let cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    return cleaned;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (role !== 'admin') return;
    const formData = new FormData(e.currentTarget);
    const customerId = formData.get("customerId") as string;
    const customer = customers?.find(c => c.id === customerId);
    const pkg = packages?.find(p => p.id === customer?.packageId);
    
    if (!pkg) {
      toast({ variant: "destructive", title: "Gagal membuat tagihan", description: "Paket pelanggan tidak ditemukan." });
      return;
    }

    const data = {
      customerId,
      amount: pkg.price,
      billingPeriod: formData.get("billingPeriod") as string,
      status: formData.get("status") as string,
      paymentDate: formData.get("status") === 'paid' ? Date.now() : null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    try {
      await addDoc(collection(db, "invoices"), data);
      toast({ title: "Tagihan Diterbitkan", description: "Invoice baru telah disimpan di sistem." });
      setIsDialogOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal menyimpan tagihan" });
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
      toast({ title: status === 'paid' ? "Status: Lunas" : "Status Tagihan Diperbarui" });
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal update status" });
    }
  };

  const handleGenerateReminder = async (payment: any) => {
    if (role !== 'admin') return;
    const customer = customerMap.get(payment.customerId);
    if (!customer) return;
    setActivePayment(payment);
    setReminderDialogOpen(true);
    setIsGenerating(true);
    setReminderMessage("");
    setCopied(false);
    try {
      const result = await generatePaymentReminder({
        customerName: customer.name,
        outstandingAmount: payment.amount,
      });
      setReminderMessage(result.message);
    } catch (error) {
      setReminderMessage(`Halo Bapak/Ibu ${customer.name}, ini adalah pengingat bahwa tagihan internet MT Network sebesar Rp ${(payment.amount || 0).toLocaleString('id-ID')} periode ${payment.billingPeriod} belum terbayar. Mohon segera melakukan pembayaran. Terima kasih.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleWhatsAppDirect = (payment: any) => {
    if (role !== 'admin') return;
    const customer = customerMap.get(payment.customerId);
    if (!customer) return;
    const message = `Halo Bapak/Ibu ${customer.name}, tagihan internet MT Network sebesar Rp ${(payment.amount || 0).toLocaleString('id-ID')} untuk periode ${payment.billingPeriod} saat ini belum lunas. Mohon untuk melakukan penyelesaian sebelum tanggal cut-off. Terima kasih.`;
    window.open(`https://wa.me/${formatWhatsAppNumber(customer.phone)}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const stats = React.useMemo(() => {
    if (!payments) return { total: 0, pending: 0, paid: 0, totalAmount: 0 };
    return {
      total: payments.length,
      pending: payments.filter(p => p.status === 'pending').length,
      paid: payments.filter(p => p.status === 'paid').length,
      totalAmount: payments.reduce((acc, curr) => acc + (Number(curr?.amount) || 0), 0)
    };
  }, [payments]);

  const filteredPayments = React.useMemo(() => {
    if (!payments) return [];
    let list = payments;
    if (statusFilter !== "all") {
      list = list.filter(p => p.status === statusFilter);
    }
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(p => {
        const c = customerMap.get(p.customerId);
        return c?.name?.toLowerCase().includes(s) || 
               p.billingPeriod?.includes(s) ||
               c?.cid?.toLowerCase().includes(s);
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
              Pencatatan invoice manual, integrasi kecerdasan AI untuk pengingat WhatsApp, dan verifikasi pelunasan pelanggan.
            </p>
          </div>

          {role === 'admin' && (
            <Button 
              onClick={() => setIsDialogOpen(true)}
              className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus className="mr-2 h-4 w-4" /> Terbitkan Invoice Manual
            </Button>
          )}
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
        {[
          { label: "Total Transaksi", value: stats.total, sub: `Akumulasi: Rp ${stats.totalAmount.toLocaleString('id-ID')}`, icon: CreditCard, color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900/40" },
          { label: "Menunggu Pelunasan", value: stats.pending, sub: "Belum masuk rekening kasir", icon: Clock, color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/40" },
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
            placeholder="Cari nama, periode, atau nomor ID..." 
            className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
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
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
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

      {/* Dialog: Terbitkan Invoice Manual */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-black">Terbitkan Invoice Manual</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Buat tagihan untuk satu pelanggan secara spesifik sesuai paket aktifnya.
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
                  {customers?.map(c => (
                    <SelectItem key={c.id} value={c.id!}>
                      {c.name} ({c.cid || c.phone || 'Tanpa CID'})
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
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right pr-6">Aksi & AI Reminder</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments?.map((payment) => (
                <TableRow key={payment.id} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                  <TableCell className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-sm shrink-0 border border-primary-100 dark:border-primary-900/50">
                        {getCustomerName(payment.customerId).charAt(0) || "U"}
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          {getCustomerName(payment.customerId)}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          ID: {payment.customerId?.substring(0, 8)}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="text-center font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700">
                      {payment.billingPeriod}
                    </span>
                  </TableCell>

                  <TableCell className="text-right font-black text-slate-900 dark:text-white text-sm">
                    Rp {(payment.amount || 0).toLocaleString('id-ID')}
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
                            className="h-8 px-3 rounded-xl font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 transition-all"
                            onClick={() => updateStatus(payment.id!, 'paid')}
                          >
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Lunas
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-xl hover:bg-emerald-50 text-emerald-600"
                            title="WhatsApp Langsung"
                            onClick={() => handleWhatsAppDirect(payment)}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-xl hover:bg-primary-50 text-primary-600"
                            title="Tulis Pengingat dengan AI"
                            onClick={() => handleGenerateReminder(payment)}
                          >
                            <Sparkles className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {role === 'admin' && payment.status === 'paid' && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-xl hover:bg-rose-50 text-rose-500"
                          title="Batal Lunas"
                          onClick={() => updateStatus(payment.id!, 'pending')}
                        >
                          <Undo2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}

              {filteredPayments?.length === 0 && !paymentsLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <Wallet className="h-10 w-10 stroke-[1.5] opacity-50" />
                      <p className="text-sm font-bold">Tidak Ada Transaksi Pembayaran</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>

      {/* AI Reminder Dialog */}
      <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <div className="h-10 w-10 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 flex items-center justify-center mb-1">
              <Sparkles className="h-5 w-5" />
            </div>
            <DialogTitle className="text-xl font-black">Asisten Pengingat AI</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Pesan ramah dan persuasif yang disusun otomatis untuk pelanggan yang bersangkutan.
            </DialogDescription>
          </DialogHeader>

          <div className="py-3">
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center py-8 space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
                <p className="text-xs text-slate-400 font-medium">Merancang pesan WhatsApp dengan AI...</p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">
                {reminderMessage}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                navigator.clipboard.writeText(reminderMessage);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
                toast({ title: "Teks Berhasil Disalin" });
              }}
              disabled={isGenerating || !reminderMessage}
              className="rounded-xl h-11 text-xs font-bold"
            >
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {copied ? "Tersalin!" : "Salin Pesan"}
            </Button>
            <Button 
              onClick={() => {
                const customer = customerMap.get(activePayment?.customerId);
                if (customer?.phone && reminderMessage) {
                  window.open(`https://wa.me/${formatWhatsAppNumber(customer.phone)}?text=${encodeURIComponent(reminderMessage)}`, '_blank');
                }
              }}
              disabled={isGenerating || !reminderMessage}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-11 text-xs font-bold"
            >
              <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Buka WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
