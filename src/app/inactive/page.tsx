"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, query, where } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Trash2, 
  Search, 
  RotateCcw, 
  UserX, 
  Archive, 
  ShieldAlert, 
  Calendar, 
  Phone, 
  MapPin,
  CheckCircle2,
  Package
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"

export default function InactiveUsersPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  const [search, setSearch] = React.useState("");

  const inactiveQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, "customers"), where("status", "==", "inactive"));
  }, [db, user]);
  const { data: inactiveCustomersRaw, isLoading } = useCollection(inactiveQuery);

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  const filteredInactive = React.useMemo(() => {
    if (!inactiveCustomersRaw) return [];
    if (!search) return inactiveCustomersRaw;
    const s = search.toLowerCase();
    return inactiveCustomersRaw.filter(c => 
      String(c?.name || '').toLowerCase().includes(s) || 
      String(c?.cid || '').toLowerCase().includes(s) ||
      String(c?.email || '').toLowerCase().includes(s) ||
      String(c?.phone || '').includes(s) ||
      String(c?.address || '').toLowerCase().includes(s)
    );
  }, [inactiveCustomersRaw, search]);

  const handleRestore = async (customer: any) => {
    if (role !== 'admin') return;
    try {
      await updateDoc(doc(db, "customers", customer.id), { 
        status: 'active', 
        deactivationDate: null,
        updatedAt: Date.now()
      });
      toast({ 
        title: "Pelanggan Diaktifkan Kembali", 
        description: `${customer.name} berhasil dipulihkan ke daftar pelanggan aktif.` 
      });
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal memulihkan status" });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (role !== 'admin') return;
    if (confirm(`Hapus pelanggan "${name}" secara permanen dari sistem? Tindakan ini tidak dapat dibatalkan.`)) {
      try {
        await deleteDoc(doc(db, "customers", id));
        toast({ title: "Arsip Dihapus Permanen", description: "Data telah dihapus dari basis data." });
      } catch (error) {
        toast({ variant: "destructive", title: "Gagal menghapus pelanggan" });
      }
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-slate-700/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-slate-300">
              <Archive className="h-3.5 w-3.5 text-slate-400" />
              <span>Arsip Pelanggan Nonaktif</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">User & Pelanggan Nonaktif</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Daftar seluruh pelanggan yang telah dinonaktifkan layanannya. Anda dapat memulihkan kembali ke status aktif sewaktu-waktu.
            </p>
          </div>

          <div className="px-5 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-right">
            <p className="text-[10px] uppercase font-bold text-slate-400">Total Arsip</p>
            <p className="text-2xl font-black text-white">{inactiveCustomersRaw?.length || 0} Pelanggan</p>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Cari berdasarkan nama, nomor CID, alamat, atau nomor HP..." 
            className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table Card */}
      <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <TableRow className="hover:bg-transparent">
                <TableHead className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Identitas Pelanggan</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Alamat & Kontak</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Status</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right pr-6">Aksi Pemulihan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInactive.map((customer) => {
                const pkg = packages?.find(p => p.id === customer.packageId);
                return (
                  <TableRow key={customer.id} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                    <TableCell className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center font-bold text-sm shrink-0 border border-slate-200 dark:border-slate-700">
                          {customer.name?.charAt(0) || "U"}
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-slate-900 dark:text-white">{customer.name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span>CID: {customer.cid || "N/A"}</span>
                            {pkg && (
                              <>
                                <span>•</span>
                                <span>{pkg.name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-0.5 text-xs">
                        <p className="text-slate-700 dark:text-slate-300 truncate max-w-xs">{customer.address || "Alamat tidak tersedia"}</p>
                        <p className="text-slate-400 font-mono text-[11px]">{customer.phone || "No HP -"}</p>
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                        Nonaktif
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {role === 'admin' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleRestore(customer)} 
                              className="h-8 px-3 rounded-xl font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 transition-all"
                            >
                              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Pulihkan
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl hover:bg-rose-50 text-rose-500" 
                              title="Hapus Permanen"
                              onClick={() => handleDelete(customer.id, customer.name)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {filteredInactive.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={4} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <Archive className="h-10 w-10 opacity-40 stroke-[1.5]" />
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Tidak Ada Pelanggan Nonaktif</p>
                      <p className="text-xs text-slate-400">Seluruh pelanggan saat ini berstatus aktif.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  );
}
