"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, query, where, addDoc, updateDoc, doc } from "firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/use-auth"
import { 
  Users, 
  AlertCircle, 
  Wrench, 
  CheckCircle2, 
  Clock, 
  Search, 
  MapPin, 
  Phone, 
  Cpu, 
  Package, 
  User,
  Edit2,
  Send,
  Sparkles,
  Layers,
  Inbox
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"

const safeFormatDate = (val: any) => {
  if (!val) return "-";
  try {
    let date: Date;
    if (typeof val === 'number') {
      date = new Date(val);
    } else if (typeof val === 'object' && val.seconds) {
      date = new Date(val.seconds * 1000);
    } else {
      date = new Date(val);
    }
    if (isNaN(date.getTime())) return "-";
    return format(date, "dd MMM yyyy, HH:mm", { locale: localeId });
  } catch {
    return "-";
  }
};

export default function LaporanGangguanPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role, username } = useAuth();
  
  const [selectedCustomerId, setSelectedCustomerId] = React.useState<string | null>(null);
  const [reportText, setReportText] = React.useState("");
  const [fixTexts, setFixTexts] = React.useState<Record<string, string>>({});
  
  // Edit State
  const [editingIssueId, setEditingIssueId] = React.useState<string | null>(null);
  const [editingReportText, setEditingReportText] = React.useState("");
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  // 1. Fetch Customers
  const customersQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "customers"), where("status", "==", "active"));
  }, [db, user]);
  const { data: customers } = useCollection(customersQuery);

  // 2. Fetch Active Issues (No composite index required: sort client-side in memory)
  const activeIssuesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(db, "issues"), 
      where("status", "==", "pending")
    );
  }, [db, user]);
  const { data: activeIssuesRaw } = useCollection(activeIssuesQuery);

  const activeIssues = React.useMemo(() => {
    if (!activeIssuesRaw) return [];
    return [...activeIssuesRaw].sort((a, b) => {
      const getTimestamp = (val: any) => {
        if (!val) return 0;
        if (typeof val === 'number') return val;
        if (typeof val === 'object' && val.seconds) return val.seconds * 1000;
        const parsed = new Date(val).getTime();
        return isNaN(parsed) ? 0 : parsed;
      };
      return getTimestamp(b.createdAt) - getTimestamp(a.createdAt);
    });
  }, [activeIssuesRaw]);

  // 3. Fetch Service Packages
  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  const selectedCustomer = React.useMemo(() => {
    return customers?.find(c => c.id === selectedCustomerId);
  }, [customers, selectedCustomerId]);

  const getPackageName = (id: string) => {
    return packages?.find(p => p.id === id)?.name || "N/A";
  };

  // HANDLERS
  const handleKirimLaporan = async () => {
    if (!selectedCustomerId || !reportText) {
      toast({ variant: "destructive", title: "Lengkapi data laporan", description: "Pilih pelanggan dan tulis deskripsi gangguan." });
      return;
    }

    try {
      await addDoc(collection(db, "issues"), {
        customerId: selectedCustomerId,
        customerName: selectedCustomer?.name || "N/A",
        reportDescription: reportText,
        fixDescription: "",
        status: "pending",
        createdAt: Date.now(),
        reporter: username || "Staff"
      });
      
      toast({ title: "Laporan Berhasil Terkirim", description: "Tiket gangguan baru telah terdaftar di sistem antrean." });
      setReportText("");
      setSelectedCustomerId(null);
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal mengirim laporan" });
    }
  };

  const handleSaveEksekusi = async (issueId: string) => {
    if (role !== 'admin') return;
    const fixText = fixTexts[issueId];
    
    if (!fixText) {
      toast({ variant: "destructive", title: "Isi catatan perbaikan terlebih dahulu" });
      return;
    }

    try {
      await updateDoc(doc(db, "issues", issueId), {
        fixDescription: fixText,
        status: "completed",
        solvedAt: Date.now()
      });
      
      toast({ title: "Gangguan Selesai Ditangani", description: "Tiket berhasil ditutup dan tersimpan di log riwayat." });
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal menyelesaikan tiket" });
    }
  };

  const handleOpenEdit = (issue: any) => {
    setEditingIssueId(issue.id);
    setEditingReportText(issue.reportDescription);
    setIsEditDialogOpen(true);
  };

  const handleUpdateReportDescription = async () => {
    if (!editingIssueId || !editingReportText) return;

    try {
      await updateDoc(doc(db, "issues", editingIssueId), {
        reportDescription: editingReportText
      });
      
      toast({ title: "Laporan Diperbarui", description: "Catatan gangguan pelanggan telah disimpan." });
      setIsEditDialogOpen(false);
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal memperbarui laporan" });
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-amber-300">
              <Wrench className="h-3.5 w-3.5 text-amber-400" />
              <span>Pusat Trouble Ticket & Helpdesk</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Laporan Gangguan Jaringan</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Catat keluhan kendala internet pelanggan, koordinasikan penugasan teknisi, dan pantau penyelesaian perbaikan.
            </p>
          </div>

          <div className="px-5 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-right">
            <p className="text-[10px] uppercase font-bold text-slate-400">Antrean Aktif</p>
            <p className="text-2xl font-black text-amber-400">{activeIssues?.length || 0} Tiket Menunggu</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Input Form (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-50/80 dark:bg-slate-800/50 p-5 border-b border-slate-200/80 dark:border-slate-800">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-600 flex items-center justify-center font-bold text-xs">
                  1
                </div>
                Pilih Pelanggan Terkena Kendala
              </CardTitle>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Pilih dari Daftar Pelanggan Aktif</Label>
                <Select value={selectedCustomerId || ""} onValueChange={setSelectedCustomerId}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="Pilih nama pelanggan..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 rounded-xl">
                    {customers?.map(c => (
                      <SelectItem key={c.id} value={c.id!}>
                        {c.name} {c.cid ? `(${c.cid})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedCustomer && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3 animate-in fade-in duration-200">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Alamat Pemasangan</p>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{selectedCustomer.address || "Alamat belum dilengkapi"}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Kontak WhatsApp</p>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5 font-mono">
                        <Phone className="h-3 w-3 text-emerald-500 shrink-0" />
                        <span>{selectedCustomer.phone || "-"}</span>
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Paket Langganan</p>
                      <Badge variant="secondary" className="text-[10px] font-bold">
                        <Package className="h-3 w-3 mr-1" />
                        {getPackageName(selectedCustomer.packageId)}
                      </Badge>
                    </div>
                  </div>

                  {selectedCustomer.modemSnMac && (
                    <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                      <p className="text-[10px] uppercase font-bold text-slate-400">SN / MAC Modem</p>
                      <p className="text-xs font-mono text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <Cpu className="h-3 w-3 text-primary-500" />
                        <span>{selectedCustomer.modemSnMac}</span>
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Form Step 2 */}
          <Card className={cn(
            "modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden transition-all duration-300",
            !selectedCustomerId && "opacity-50 pointer-events-none"
          )}>
            <CardHeader className="bg-slate-50/80 dark:bg-slate-800/50 p-5 border-b border-slate-200/80 dark:border-slate-800">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                Deskripsi Kendala & Kirim Tiket
              </CardTitle>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">Rincian Keluhan Pelanggan</Label>
                <Textarea 
                  placeholder="Contoh: Lampu indikator LOS modem berkedip merah sejak pagi, redaman tinggi, atau kabel FO putus tertimpa ranting..."
                  className="min-h-[120px] rounded-2xl resize-none text-xs leading-relaxed"
                  value={reportText}
                  onChange={(e) => setReportText(e.target.value)}
                />
              </div>

              <Button 
                onClick={handleKirimLaporan} 
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs h-11 rounded-2xl shadow-lg shadow-rose-600/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
                disabled={!selectedCustomerId || !reportText}
              >
                <Send className="mr-2 h-4 w-4" /> Kirim Tiket Gangguan
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Queue & Action List (7 cols) */}
        <div className="lg:col-span-7">
          <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden h-full flex flex-col">
            <CardHeader className="bg-slate-50/80 dark:bg-slate-800/50 p-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-amber-500" />
                  Antrean Perbaikan Lapangan ({activeIssues?.length || 0})
                </CardTitle>
                <CardDescription className="text-xs">
                  Daftar laporan yang sedang menunggu tindakan teknisi.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="p-0 flex-1">
              <ScrollArea className="h-[620px]">
                <div className="p-5 space-y-4">
                  {activeIssues?.map((issue) => (
                    <div 
                      key={issue.id} 
                      className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4 transition-all hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white">{issue.customerName}</h4>
                            <Badge className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800 text-[10px] font-bold">
                              Antrean
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <Clock className="h-3 w-3" />
                            <span>{safeFormatDate(issue.createdAt)}</span>
                            <span>•</span>
                            <User className="h-3 w-3" />
                            <span>Pelapor: {issue.reporter || "Staff"}</span>
                          </div>
                        </div>

                        {(role === 'admin' || issue.reporter === username) && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-xl hover:bg-slate-100 text-slate-500"
                            title="Edit Catatan Laporan"
                            onClick={() => handleOpenEdit(issue)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>

                      {/* Complaint box */}
                      <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                        <span className="font-bold text-rose-700 dark:text-rose-400">Keluhan: </span>
                        {issue.reportDescription}
                      </div>

                      {/* Execution Area (Admin only) */}
                      {role === 'admin' ? (
                        <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                          <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            Pencatatan Solusi & Penyelesaian
                          </Label>
                          <Textarea 
                            placeholder="Tulis tindakan perbaikan (contoh: sambung ulang core FO, ganti adaptor modem, reset konfigurasi)..."
                            className="text-xs min-h-[70px] rounded-xl resize-none bg-slate-50 dark:bg-slate-800/50"
                            value={fixTexts[issue.id!] || ""}
                            onChange={(e) => setFixTexts(prev => ({ ...prev, [issue.id!]: e.target.value }))}
                          />
                          <Button 
                            className="w-full h-9 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                            onClick={() => handleSaveEksekusi(issue.id!)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Tandai Selesai & Tutup Tiket
                          </Button>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-center text-xs text-slate-500 font-medium">
                          Menunggu penanganan & penyelesaian oleh Admin/Teknisi
                        </div>
                      )}
                    </div>
                  ))}

                  {activeIssues?.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-24 text-center space-y-2 text-slate-400">
                      <div className="h-14 w-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                        <CheckCircle2 className="h-8 w-8" />
                      </div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Semua Jaringan Normal</h4>
                      <p className="text-xs text-slate-400 max-w-xs">
                        Tidak ada tiket gangguan aktif. Seluruh jaringan pelanggan beroperasi lancar.
                      </p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-black">Edit Laporan Gangguan</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Perbarui rincian catatan keluhan pelanggan jika terdapat penambahan informasi.
            </DialogDescription>
          </DialogHeader>

          <div className="py-3 space-y-2">
            <Label className="text-xs font-bold">Deskripsi Gangguan</Label>
            <Textarea 
              value={editingReportText}
              onChange={(e) => setEditingReportText(e.target.value)}
              className="min-h-[120px] rounded-2xl text-xs resize-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="rounded-xl h-11 text-xs">
              Batal
            </Button>
            <Button onClick={handleUpdateReportDescription} className="rounded-xl h-11 text-xs font-bold bg-primary-600 hover:bg-primary-700 text-white">
              Simpan Perubahan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
