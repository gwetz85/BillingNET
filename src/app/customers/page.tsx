"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, addDoc, query, where, limit } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Search, 
  User, 
  Eye, 
  Phone, 
  MapPin, 
  Cpu, 
  CreditCard, 
  Wrench, 
  AlertCircle, 
  UserCircle2, 
  ShieldAlert, 
  RefreshCw,
  LayoutGrid,
  List,
  MessageSquare,
  Users
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/use-auth"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { formatRupiah } from "@/lib/format"

export default function CustomersPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role, username } = useAuth();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "passive" | "isolated">("all");
  const [viewMode, setViewMode] = React.useState<"grid" | "table">("grid");
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = React.useState(false);
  const [isNoteDialogOpen, setIsNoteDialogOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<any | null>(null);
  const [viewingCustomer, setViewingCustomer] = React.useState<any | null>(null);
  const [notingCustomer, setNotingCustomer] = React.useState<any | null>(null);

  const [currentPeriod, setCurrentPeriod] = React.useState("");
  const [isAfterCutoff, setIsAfterCutoff] = React.useState(false);
  const [limitCount, setLimitCount] = React.useState(50);

  React.useEffect(() => {
    const now = new Date();
    setCurrentPeriod(now.toISOString().slice(0, 7));
    setIsAfterCutoff(now.getDate() > 8);
  }, []);

  const customersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(db, "customers"), 
      where("status", "in", ["active", "passive"]),
      limit(limitCount)
    );
  }, [db, user, limitCount]);
  const { data: customersRaw, isLoading: customersLoading } = useCollection(customersQuery);

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  const invoicesQuery = useMemoFirebase(() => {
    if (!user || !currentPeriod) return null;
    return query(collection(db, "invoices"), where("billingPeriod", "==", currentPeriod));
  }, [db, currentPeriod, user]);
  const { data: currentPeriodInvoices } = useCollection(invoicesQuery);

  const currentInvoiceMap = React.useMemo(() => {
    const map = new Map();
    currentPeriodInvoices?.forEach(inv => map.set(inv.customerId, inv));
    return map;
  }, [currentPeriodInvoices]);

  const viewInvoicesQuery = useMemoFirebase(() => {
    if (!viewingCustomer?.id || !user) return null;
    return query(
      collection(db, "invoices"), 
      where("customerId", "==", viewingCustomer.id)
    );
  }, [db, viewingCustomer, user]);
  const { data: customerInvoices } = useCollection(viewInvoicesQuery);

  const isIsolated = React.useCallback((customer: any) => {
    if (!customer || customer.status !== 'active') return false;
    if (!isAfterCutoff) return false;
    const invoice = currentInvoiceMap.get(customer.id);
    return !invoice || invoice.status !== 'paid';
  }, [currentInvoiceMap, isAfterCutoff]);

  const filteredCustomers = React.useMemo(() => {
    if (!customersRaw) return [];
    let list = customersRaw;

    // Filter by status tab
    if (statusFilter === "active") {
      list = list.filter(c => c.status === "active" && !isIsolated(c));
    } else if (statusFilter === "passive") {
      list = list.filter(c => c.status === "passive");
    } else if (statusFilter === "isolated") {
      list = list.filter(c => isIsolated(c));
    }

    // Filter by search query
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(c => 
        String(c?.name || '').toLowerCase().includes(s) || 
        String(c?.email || '').toLowerCase().includes(s) ||
        String(c?.phone || '').includes(s) ||
        String(c?.cid || '').toLowerCase().includes(s) ||
        String(c?.modemSnMac || '').toLowerCase().includes(s)
      );
    }
    return list;
  }, [customersRaw, statusFilter, search, isIsolated]);

  const handleOpenAddDialog = () => {
    if (role !== 'admin' && role !== 'staff') return;
    setEditingCustomer(null);
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (customer: any) => {
    if (role !== 'admin' && role !== 'staff') return;
    setEditingCustomer(customer);
    setIsDialogOpen(true);
  };

  const handleOpenPreview = (customer: any) => {
    setViewingCustomer(customer);
    setIsPreviewOpen(true);
  };

  const handleOpenNoteDialog = (customer: any) => {
    if (role !== 'admin') return;
    setNotingCustomer(customer);
    setIsNoteDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newStatus = formData.get("status") as string;
    
    let deactivationDate = editingCustomer?.deactivationDate || null;
    if (newStatus === 'inactive' && editingCustomer?.status !== 'inactive') {
      deactivationDate = Date.now();
    } else if (newStatus !== 'inactive') {
      deactivationDate = null;
    }

    const data: any = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      address: formData.get("address") as string,
      modemSnMac: formData.get("modemSnMac") as string,
      packageId: formData.get("packageId") as string,
      status: newStatus,
      issueNotes: formData.get("issueNotes") as string || "",
      updatedAt: Date.now(),
      deactivationDate: deactivationDate
    };

    try {
      if (editingCustomer?.id) {
        await updateDoc(doc(db, "customers", editingCustomer.id), data);
        toast({ title: "Data pelanggan diperbarui" });
      } else {
        await addDoc(collection(db, "customers"), {
          ...data,
          createdAt: Date.now()
        });
        toast({ title: "Pelanggan baru berhasil didaftarkan" });
      }
      setIsDialogOpen(false);
      setEditingCustomer(null);
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal menyimpan data pelanggan" });
    }
  };

  const handleQuickSaveNote = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (role !== 'admin') return;
    const formData = new FormData(e.currentTarget);
    const newNoteText = formData.get("newNote") as string;
    
    const timestamp = format(new Date(), "dd/MM/yyyy HH:mm", { locale: localeId });
    const formattedNote = `[${timestamp}] ${username}: ${newNoteText}`;
    
    const currentNotes = notingCustomer?.issueNotes || "";
    const updatedNotes = currentNotes 
      ? `${formattedNote}\n---\n${currentNotes}` 
      : formattedNote;

    try {
      if (notingCustomer?.id) {
        await updateDoc(doc(db, "customers", notingCustomer.id), {
          issueNotes: updatedNotes,
          updatedAt: Date.now()
        });
        toast({ title: "Catatan gangguan berhasil disimpan" });
        setIsNoteDialogOpen(false);
        setNotingCustomer(null);
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal mencatat gangguan" });
    }
  };

  const deleteCustomer = async (id: string, name: string) => {
    if (role !== 'admin') return;
    if (confirm(`Hapus pelanggan "${name}" secara permanen? Seluruh riwayat akan dihapus.`)) {
      try {
        await deleteDoc(doc(db, "customers", id));
        toast({ title: "Pelanggan telah dihapus" });
      } catch (error) {
        toast({ variant: "destructive", title: "Gagal menghapus pelanggan" });
      }
    }
  };

  const getPackageName = (id: string) => packages?.find(p => p.id === id)?.name || "N/A";
  const formatDate = (ts: number | undefined) => {
    if (!ts) return "N/A";
    return format(new Date(ts), "dd MMMM yyyy", { locale: localeId });
  };

  const formatWhatsAppNumber = (phone: string) => {
    if (!phone) return "";
    let cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) cleaned = '62' + cleaned.substring(1);
    return cleaned;
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <Users className="h-3.5 w-3.5 text-primary-400" />
              <span>Database Pelanggan & Langganan</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Data Pelanggan</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Basis data seluruh pelanggan aktif, pasif, dan terisolir dengan sinkronisasi status tagihan cloud real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-white/10 backdrop-blur-md p-1 rounded-2xl border border-white/10">
              <button
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-2 rounded-xl text-xs font-bold transition-all",
                  viewMode === "grid" ? "bg-white text-slate-900 shadow-sm" : "text-white/70 hover:text-white"
                )}
                title="Tampilan Grid Avatar"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={cn(
                  "p-2 rounded-xl text-xs font-bold transition-all",
                  viewMode === "table" ? "bg-white text-slate-900 shadow-sm" : "text-white/70 hover:text-white"
                )}
                title="Tampilan Tabel"
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            {(role === 'admin' || role === 'staff') && (
              <Button 
                type="button" 
                className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                onClick={handleOpenAddDialog}
              >
                <Plus className="mr-2 h-4 w-4" /> Tambah Pelanggan
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Cari berdasarkan nama, email, nomor HP, atau SN modem..." 
            className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
          {[
            { id: "all", label: "Semua", count: customersRaw?.length || 0 },
            { id: "active", label: "Aktif", count: customersRaw?.filter(c => c.status === 'active' && !isIsolated(c)).length || 0 },
            { id: "passive", label: "Pasif", count: customersRaw?.filter(c => c.status === 'passive').length || 0 },
            { id: "isolated", label: "Terisolir", count: customersRaw?.filter(c => isIsolated(c)).length || 0 },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5",
                statusFilter === tab.id 
                  ? "bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm" 
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <span>{tab.label}</span>
              <span className={cn(
                "text-[10px] px-1.5 py-0.2 rounded-full",
                statusFilter === tab.id ? "bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300" : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-400"
              )}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Content Rendering: Grid vs Table */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {filteredCustomers.map((customer) => {
            const isUserIsolated = isIsolated(customer);
            return (
              <div 
                key={customer.id} 
                className="modern-card p-4 flex flex-col items-center text-center group cursor-pointer hover:-translate-y-1 transition-all duration-200"
                onClick={() => handleOpenPreview(customer)}
              >
                {/* Avatar Icon */}
                <div className="relative mb-3">
                  <div className={cn(
                    "w-16 h-16 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shadow-inner",
                    isUserIsolated 
                      ? "bg-rose-100 dark:bg-rose-950/50 text-rose-600" 
                      : (customer.status === 'active' 
                          ? "bg-blue-50 dark:bg-blue-950/50 text-primary" 
                          : "bg-amber-50 dark:bg-amber-950/50 text-amber-600")
                  )}>
                    {isUserIsolated ? (
                      <ShieldAlert className="h-8 w-8 animate-pulse text-rose-500" />
                    ) : (
                      <span className="text-xl font-black uppercase font-mono">
                        {(customer.name || "P").substring(0, 2)}
                      </span>
                    )}
                  </div>

                  {/* Pulsing Status Dot */}
                  <div className={cn(
                    "absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm",
                    isUserIsolated ? "bg-rose-500" : (customer.status === 'active' ? "bg-emerald-500" : "bg-amber-500")
                  )}>
                    <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  </div>
                </div>

                <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate w-full group-hover:text-primary transition-colors">
                  {customer.name || "N/A"}
                </h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate w-full mt-0.5">
                  {getPackageName(customer.packageId)}
                </p>

                {/* Quick actions row */}
                <div className="flex items-center gap-1 mt-3 pt-3 border-t border-border/80 w-full justify-center" onClick={(e) => e.stopPropagation()}>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 rounded-lg text-slate-500 hover:text-primary"
                    onClick={() => handleOpenPreview(customer)}
                    title="Lihat Detail"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                  {(role === 'admin' || role === 'staff') && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 rounded-lg text-slate-500 hover:text-primary"
                      onClick={() => handleOpenEditDialog(customer)}
                      title="Edit Data"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {customer.phone && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 rounded-lg text-emerald-600 hover:bg-emerald-50"
                      onClick={() => window.open(`https://wa.me/${formatWhatsAppNumber(customer.phone)}`, '_blank')}
                      title="Kirim WhatsApp"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="modern-card overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-border/80">
                <TableRow>
                  <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500">Nama Pelanggan</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Paket</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Telepon</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Status</TableHead>
                  <TableHead className="text-right px-6 text-xs font-bold uppercase tracking-wider text-slate-500">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((customer) => {
                  const isUserIsolated = isIsolated(customer);
                  return (
                    <TableRow key={customer.id} className="modern-table-row">
                      <TableCell className="py-4 px-6">
                        <div className="font-bold text-slate-900 dark:text-white text-sm">{customer.name}</div>
                        <div className="text-xs text-slate-400 truncate max-w-xs">{customer.address || "-"}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-bold text-primary border-primary/20 bg-primary/5 rounded-lg px-2.5 py-0.5 text-xs">
                          {getPackageName(customer.packageId)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {customer.phone || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider",
                          isUserIsolated 
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200"
                            : (customer.status === 'active' 
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200" 
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200")
                        )}>
                          {isUserIsolated ? "TERISOLIR" : (customer.status === 'active' ? "AKTIF" : "PASIF")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right px-6">
                        <div className="flex justify-end gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-lg"
                            onClick={() => handleOpenPreview(customer)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {(role === 'admin' || role === 'staff') && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-lg"
                              onClick={() => handleOpenEditDialog(customer)}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {role === 'admin' && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50"
                              onClick={() => deleteCustomer(customer.id, customer.name)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* Load More Button */}
      {!search && (customersRaw?.length || 0) >= limitCount && (
        <div className="flex justify-center pt-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-xl font-bold text-xs h-10 px-5 border-border/80"
            onClick={() => setLimitCount(prev => prev + 50)}
          >
            <RefreshCw className="mr-2 h-4 w-4" /> Muat Lebih Banyak (Menampilkan {customersRaw?.length})
          </Button>
        </div>
      )}

      {/* Dialog Registrasi / Edit Profil */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden border-none shadow-2xl rounded-2xl bg-white dark:bg-slate-900 flex flex-col max-h-[92vh]">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white shrink-0">
            <DialogTitle className="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
              <User className="h-5 w-5" />
              {editingCustomer ? "Edit Profil Pelanggan" : "Registrasi Pelanggan Baru"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-slate-500">Nama Lengkap</Label>
                  <Input id="name" name="name" defaultValue={editingCustomer?.name} required className="h-11 rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-500">Email</Label>
                  <Input id="email" name="email" type="email" defaultValue={editingCustomer?.email} required className="h-11 rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-slate-500">Nomor Telepon / WhatsApp</Label>
                  <Input id="phone" name="phone" defaultValue={editingCustomer?.phone} required className="h-11 rounded-xl" />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="modemSnMac" className="text-xs font-bold uppercase tracking-wider text-slate-500">Serial Number (SN) / MAC Modem</Label>
                  <Input id="modemSnMac" name="modemSnMac" defaultValue={editingCustomer?.modemSnMac} className="h-11 rounded-xl font-mono" />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="address" className="text-xs font-bold uppercase tracking-wider text-slate-500">Alamat Lengkap</Label>
                  <Input id="address" name="address" defaultValue={editingCustomer?.address} required className="h-11 rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="packageId" className="text-xs font-bold uppercase tracking-wider text-slate-500">Paket Internet</Label>
                  <Select name="packageId" defaultValue={editingCustomer?.packageId}>
                    <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Pilih paket" /></SelectTrigger>
                    <SelectContent>
                      {packages?.map(pkg => (
                        <SelectItem key={pkg.id} value={pkg.id!}>
                          {pkg.name} - {formatRupiah(pkg.price)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="status" className="text-xs font-bold uppercase tracking-wider text-slate-500">Status Pelanggan</Label>
                  <Select name="status" defaultValue={editingCustomer?.status || "active"}>
                    <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Aktif</SelectItem>
                      <SelectItem value="passive">Pasif</SelectItem>
                      <SelectItem value="inactive">Non-Aktif (Berhenti)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="sm:col-span-2 space-y-1.5 pt-2 border-t">
                  <Label htmlFor="issueNotes" className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5" /> Riwayat / Catatan Gangguan Khusus
                  </Label>
                  <Textarea 
                    id="issueNotes" 
                    name="issueNotes" 
                    defaultValue={editingCustomer?.issueNotes}
                    placeholder="Catatan kendala teknis atau riwayat penanganan..."
                    className="min-h-[90px] rounded-xl font-mono text-xs"
                  />
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="p-4 md:p-6 border-t bg-slate-50 dark:bg-slate-800/50">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-xl h-11 px-5">
                Batal
              </Button>
              <Button type="submit" className="rounded-xl h-11 px-6 font-bold bg-primary hover:bg-primary/90 text-white shadow-md">
                Simpan Profil
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Preview Lengkap Pelanggan */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden border-none shadow-2xl rounded-2xl bg-white dark:bg-slate-900 flex flex-col max-h-[92vh]">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-700 to-indigo-800 text-white shrink-0">
            <DialogTitle className="text-lg font-black uppercase tracking-tight text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5" /> Detail Profil Pelanggan
              </div>
              <Badge variant="outline" className="border-white/40 text-white text-[10px] font-bold">
                Terdaftar: {formatDate(viewingCustomer?.createdAt)}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 p-6 md:p-8">
            {viewingCustomer && (
              <div className="space-y-6">
                {/* Header card with quick actions */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">{viewingCustomer.name}</h2>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                      <Phone className="h-3 w-3 text-primary" /> {viewingCustomer.phone || "-"}
                      <span className="mx-1">•</span>
                      <MapPin className="h-3 w-3 text-rose-500" /> {viewingCustomer.address || "-"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewingCustomer.phone && (
                      <Button 
                        size="sm" 
                        className="rounded-xl h-9 font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                        onClick={() => window.open(`https://wa.me/${formatWhatsAppNumber(viewingCustomer.phone)}`, '_blank')}
                      >
                        <MessageSquare className="h-3.5 w-3.5 mr-1.5" /> WhatsApp
                      </Button>
                    )}
                    {(role === 'admin' || role === 'staff') && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="rounded-xl h-9 font-bold text-xs"
                        onClick={() => { setIsPreviewOpen(false); handleOpenEditDialog(viewingCustomer); }}
                      >
                        <Edit2 className="h-3.5 w-3.5 mr-1.5" /> Edit
                      </Button>
                    )}
                  </div>
                </div>

                {/* Grid info */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border bg-card">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Paket Internet</span>
                    <span className="text-sm font-black text-primary">{getPackageName(viewingCustomer.packageId)}</span>
                  </div>
                  <div className="p-4 rounded-xl border bg-card">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Status Layanan</span>
                    <Badge className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase",
                      isIsolated(viewingCustomer) ? "bg-rose-600" : (viewingCustomer.status === 'active' ? "bg-emerald-600" : "bg-amber-500")
                    )}>
                      {isIsolated(viewingCustomer) ? "TERISOLIR" : (viewingCustomer.status?.toUpperCase() || "N/A")}
                    </Badge>
                  </div>
                  <div className="p-4 rounded-xl border bg-card">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">SN / MAC Modem</span>
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">{viewingCustomer.modemSnMac || "-"}</span>
                  </div>
                </div>

                {/* Payment History preview */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-primary" /> Riwayat Tagihan & Pembayaran
                  </h3>
                  <div className="rounded-xl border overflow-hidden">
                    <Table>
                      <TableHeader className="bg-slate-50 dark:bg-slate-800/50">
                        <TableRow className="h-9">
                          <TableHead className="text-xs font-bold uppercase px-4">Periode</TableHead>
                          <TableHead className="text-xs font-bold uppercase px-4">Status</TableHead>
                          <TableHead className="text-xs font-bold uppercase px-4 text-right">Nominal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {customerInvoices?.sort((a,b) => b.billingPeriod.localeCompare(a.billingPeriod)).slice(0, 5).map((inv) => (
                          <TableRow key={inv.id} className="h-10">
                            <TableCell className="text-xs font-bold px-4">{inv.billingPeriod}</TableCell>
                            <TableCell className="px-4">
                              <Badge variant="outline" className={cn(
                                "text-[9px] font-bold px-2 py-0.5 rounded-full uppercase",
                                inv.status === 'paid' ? "text-emerald-600 border-emerald-300 bg-emerald-50" : "text-amber-600 border-amber-300 bg-amber-50"
                              )}>
                                {inv.status === 'paid' ? 'LUNAS' : 'PENDING'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-right font-black font-mono px-4">
                              {formatRupiah(Number(inv.amount || 0))}
                            </TableCell>
                          </TableRow>
                        ))}
                        {(!customerInvoices || customerInvoices.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={3} className="text-center text-xs text-slate-400 py-6">
                              Belum ada riwayat tagihan.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Riwayat Gangguan */}
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
                    <Wrench className="h-4 w-4" /> Catatan Kendala Teknis
                  </h3>
                  <div className="p-4 rounded-xl border border-rose-100 bg-rose-50/30 dark:bg-rose-950/20 dark:border-rose-900/40 text-xs font-mono leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                    {viewingCustomer.issueNotes || "Tidak ada riwayat catatan kendala teknis."}
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Dialog Catat Gangguan Cepat */}
      <Dialog open={isNoteDialogOpen} onOpenChange={setIsNoteDialogOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-2xl bg-white dark:bg-slate-900">
          <DialogHeader className="p-5 bg-rose-600 text-white">
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-white">
              <AlertCircle className="h-5 w-5" /> Catat Gangguan: {notingCustomer?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleQuickSaveNote} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="newNote" className="text-xs font-bold uppercase tracking-wider text-slate-500">Rincian Kendala / Keluhan</Label>
              <Textarea 
                id="newNote" 
                name="newNote" 
                placeholder="Contoh: Lampu LOS merah, kabel putus di tiang..."
                className="min-h-[100px] rounded-xl text-xs resize-none"
                required
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsNoteDialogOpen(false)} className="rounded-xl h-10">Batal</Button>
              <Button type="submit" className="rounded-xl h-10 font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md">Simpan Catatan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
