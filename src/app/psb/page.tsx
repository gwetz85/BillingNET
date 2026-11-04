"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, addDoc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Edit2, Search, UserPlus, Eye, FileText, Printer, X, Phone, MapPin, Cpu, CheckCircle2, Clock } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { useAuth } from "@/hooks/use-auth"
import { formatRupiah } from "@/lib/format"

export default function PSBPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  const [search, setSearch] = React.useState("");
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = React.useState(false);
  const [editingPSB, setEditingPSB] = React.useState<any | null>(null);
  const [viewingPSB, setViewingPSB] = React.useState<any | null>(null);
  const [showContract, setShowContract] = React.useState(false);
  const [activeContractData, setActiveContractData] = React.useState<any>(null);

  const psbQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "psbRequests");
  }, [db, user]);
  const { data: psbRequestsRaw, isLoading } = useCollection(psbQuery);

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages } = useCollection(packagesQuery);

  const psbRequests = React.useMemo(() => {
    if (!psbRequestsRaw) return [];
    if (!search) return psbRequestsRaw;
    const s = search.toLowerCase();
    return psbRequestsRaw.filter(p => 
      p.name?.toLowerCase().includes(s) || 
      p.phone?.includes(s) ||
      p.email?.toLowerCase().includes(s) ||
      p.modemSnMac?.toLowerCase().includes(s)
    );
  }, [psbRequestsRaw, search]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const status = formData.get("status") as string;
    const pkgId = formData.get("packageId") as string;
    const pkg = packages?.find(p => p.id === pkgId);

    const data = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      address: formData.get("address") as string,
      modemSnMac: formData.get("modemSnMac") as string,
      packageId: pkgId,
      status: status,
      updatedAt: Date.now()
    };

    try {
      if (status === 'aktif') {
        if (role !== 'admin') {
          toast({ variant: "destructive", title: "Hanya Admin yang dapat melakukan Aktivasi" });
          return;
        }
        const customerData = {
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          modemSnMac: data.modemSnMac,
          packageId: data.packageId,
          status: 'active',
          createdAt: Date.now(),
        };
        
        const docRef = await addDoc(collection(db, "customers"), customerData);
        if (editingPSB?.id) await deleteDoc(doc(db, "psbRequests", editingPSB.id));

        setActiveContractData({
          ...customerData,
          id: docRef.id,
          packageName: pkg?.name,
          packageSpeed: pkg?.speed,
          packagePrice: pkg?.price
        });

        toast({ title: "Aktivasi Pelanggan Berhasil!" });
        setIsDialogOpen(false);
        setTimeout(() => setShowContract(true), 400);
      } else {
        if (editingPSB?.id) {
          if (role !== 'admin') {
            toast({ variant: "destructive", title: "Hanya Admin yang dapat mengubah data" });
            return;
          }
          await updateDoc(doc(db, "psbRequests", editingPSB.id), data);
          toast({ title: "Data PSB berhasil diperbarui" });
        } else {
          await addDoc(collection(db, "psbRequests"), { ...data, createdAt: Date.now() });
          toast({ title: "Permintaan PSB baru berhasil didaftarkan" });
        }
        setIsDialogOpen(false);
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Terjadi kesalahan saat memproses data" });
    }
  };

  const getPackageName = (id: string) => packages?.find(p => p.id === id)?.name || "N/A";

  const handlePrintContract = () => {
    window.print();
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-300">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <UserPlus className="h-5 w-5" />
            </div>
            Pasang Sambungan Baru (PSB)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola antrean permohonan pasang baru dan aktivasi langsung ke pelanggan resmi.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button 
            onClick={() => { setEditingPSB(null); setIsDialogOpen(true); }}
            className="h-11 px-5 rounded-xl font-bold bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Input PSB Baru
          </Button>
        </div>
      </div>

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="modern-card p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Total Permintaan</span>
          <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{psbRequestsRaw?.length || 0}</span>
        </div>
        <div className="modern-card p-4">
          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider block mb-1">Menunggu Aktivasi</span>
          <span className="text-2xl font-black text-amber-600 tabular-nums">
            {psbRequestsRaw?.filter(p => p.status !== 'aktif')?.length || 0}
          </span>
        </div>
        <div className="modern-card p-4 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wider block mb-1">Pilihan Paket</span>
          <span className="text-2xl font-black text-blue-600 tabular-nums">{packages?.length || 0}</span>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Cari nama, telepon, atau SN modem..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-11 pl-10 pr-4 rounded-xl border-border/80 bg-card text-xs sm:text-sm shadow-sm"
        />
      </div>

      {/* Data Table */}
      <div className="modern-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-border/80">
              <TableRow>
                <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500">Calon Pelanggan</TableHead>
                <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Paket Pilihan</TableHead>
                <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Perangkat / SN</TableHead>
                <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Status</TableHead>
                <TableHead className="text-right px-6 text-xs font-bold uppercase tracking-wider text-slate-500">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {psbRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-xs text-slate-400">
                    Tidak ada antrean permintaan PSB saat ini.
                  </TableCell>
                </TableRow>
              ) : (
                psbRequests.map((request) => (
                  <TableRow key={request.id} className="modern-table-row">
                    <TableCell className="py-4 px-6">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{request.name}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Phone className="h-3 w-3 text-slate-400" /> {request.phone || "-"}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="h-3 w-3 text-slate-400" /> {request.address || "-"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-bold text-primary border-primary/20 bg-primary/5 rounded-lg px-2.5 py-1 text-xs">
                        {getPackageName(request.packageId)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-300">
                      {request.modemSnMac || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                        MENUNGGU AKTIVASI
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right px-6">
                      <div className="flex justify-end gap-1.5">
                        {role === 'admin' && (
                          <Button 
                            variant="default" 
                            size="sm"
                            className="h-8 px-3 rounded-lg font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => { setEditingPSB(request); setIsDialogOpen(true); }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Aktivasi
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          onClick={() => { setEditingPSB(request); setIsDialogOpen(true); }}
                        >
                          <Edit2 className="h-3.5 w-3.5 text-slate-600" />
                        </Button>
                        {role === 'admin' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            onClick={async () => {
                              if (confirm(`Hapus permintaan PSB atas nama ${request.name}?`)) {
                                await deleteDoc(doc(db, "psbRequests", request.id));
                                toast({ title: "Permintaan PSB dihapus" });
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Form Dialog for Input / Edit / Activation */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden border-none shadow-2xl rounded-2xl bg-white dark:bg-slate-900">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
            <DialogTitle className="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              {editingPSB ? "Edit & Aktivasi Pelanggan PSB" : "Input Permintaan Sambungan Baru"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Nama Lengkap</Label>
                <Input name="name" defaultValue={editingPSB?.name} placeholder="Nama calon pelanggan" required className="h-11 rounded-xl" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Email</Label>
                <Input name="email" type="email" defaultValue={editingPSB?.email} placeholder="email@contoh.com" required className="h-11 rounded-xl" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Nomor Telepon / WA</Label>
                <Input name="phone" defaultValue={editingPSB?.phone} placeholder="08xxxxxxxxxx" required className="h-11 rounded-xl" />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Alamat Pemasangan</Label>
                <Input name="address" defaultValue={editingPSB?.address} placeholder="Alamat lengkap lokasi pemasangan" required className="h-11 rounded-xl" />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Serial Number (SN) / MAC Modem</Label>
                <Input name="modemSnMac" defaultValue={editingPSB?.modemSnMac} placeholder="Contoh: ZTEGC1234567 / 00:11:22:33:44:55" className="h-11 rounded-xl font-mono" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Paket Internet</Label>
                <Select name="packageId" defaultValue={editingPSB?.packageId}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Pilih Paket Layanan" /></SelectTrigger>
                  <SelectContent>
                    {packages?.map(p => (
                      <SelectItem key={p.id} value={p.id!}>
                        {p.name} - {formatRupiah(p.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Status PSB</Label>
                <Select name="status" defaultValue={editingPSB?.status || "pasif"} disabled={role !== 'admin'}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pasif">Pasif (Menunggu)</SelectItem>
                    <SelectItem value="aktif" className="text-emerald-600 font-bold">Aktif & Aktivasi ke Pelanggan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="submit" className="w-full h-11 rounded-xl font-bold bg-primary hover:bg-primary/90 text-white shadow-md">
                {editingPSB?.status === 'aktif' ? "Simpan & Cetak Kontrak" : "Simpan Data Permintaan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Contract Dialog Modal */}
      <Dialog open={showContract} onOpenChange={setShowContract}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden border-none shadow-2xl rounded-2xl bg-white text-slate-900">
          <DialogHeader className="p-5 bg-slate-900 text-white flex flex-row items-center justify-between no-print">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" /> Surat Perjanjian Berlangganan Internet
            </DialogTitle>
            <div className="flex gap-2">
              <Button size="sm" onClick={handlePrintContract} className="bg-primary hover:bg-primary/90 text-white font-bold h-9">
                <Printer className="h-4 w-4 mr-1.5" /> Cetak Kontrak
              </Button>
            </div>
          </DialogHeader>

          <ScrollArea className="max-h-[75vh] p-8 bg-white">
            <div id="contract-print-area" className="space-y-6 text-xs leading-relaxed max-w-2xl mx-auto">
              <div className="text-center border-b pb-4">
                <h2 className="text-lg font-black uppercase text-slate-900">MTNETWORK MANDIRI SOLUTION</h2>
                <p className="text-[11px] text-slate-500">SURAT PERJANJIAN BERLANGGANAN LAYANAN INTERNET</p>
              </div>

              {activeContractData && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border">
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Nama Pelanggan:</span>
                      <span className="font-bold text-slate-900 text-sm">{activeContractData.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Telepon:</span>
                      <span className="font-bold text-slate-900">{activeContractData.phone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Alamat:</span>
                      <span className="font-medium text-slate-800">{activeContractData.address}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Paket Layanan:</span>
                      <span className="font-bold text-primary">{activeContractData.packageName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Biaya Bulanan:</span>
                      <span className="font-bold font-mono text-slate-900">{formatRupiah(Number(activeContractData.packagePrice || 0))}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">SN / MAC Modem:</span>
                      <span className="font-mono text-slate-900">{activeContractData.modemSnMac || "-"}</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-[11px] text-slate-600">
                    <p>1. Pelanggan setuju untuk mematuhi seluruh syarat dan ketentuan layanan MTNETWORK MANDIRI SOLUTION.</p>
                    <p>2. Pembayaran iuran bulanan wajib dilakukan sebelum tanggal 10 setiap bulannya.</p>
                    <p>3. Perangkat modem yang dipinjamkan wajib dirawat dan dikembalikan apabila masa berlangganan berakhir.</p>
                  </div>

                  <div className="pt-8 grid grid-cols-2 text-center text-xs">
                    <div>
                      <p className="font-bold text-slate-900 mb-16">Pihak Penyedia Layanan</p>
                      <p className="font-bold">( MT NETWORK )</p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 mb-16">Pihak Pelanggan</p>
                      <p className="font-bold">( {activeContractData.name} )</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  )
}
