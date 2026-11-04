"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, addDoc, query, orderBy } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Edit2, CheckCircle2, UserPlus, Phone, MapPin, Search, FileText, Printer, Check, Wifi, Package, Layers } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { formatRupiah } from "@/lib/format"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"

export default function PSBPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const { role } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingPSB, setEditingPSB] = React.useState<any | null>(null);
  const [search, setSearch] = React.useState("");
  const [showContract, setShowContract] = React.useState(false);
  const [activeContractData, setActiveContractData] = React.useState<any | null>(null);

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
    const sorted = [...psbRequestsRaw].sort((a, b) => (Number(b?.createdAt) || 0) - (Number(a?.createdAt) || 0));
    if (!search) return sorted;
    const s = search.toLowerCase();
    return sorted.filter(p => 
      String(p?.name || '').toLowerCase().includes(s) || 
      String(p?.phone || '').includes(s) || 
      String(p?.address || '').toLowerCase().includes(s) ||
      String(p?.modemSnMac || '').toLowerCase().includes(s)
    );
  }, [psbRequestsRaw, search]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      address: formData.get("address") as string,
      modemSnMac: formData.get("modemSnMac") as string,
      packageId: formData.get("packageId") as string,
      status: formData.get("status") as string,
      updatedAt: Date.now()
    };

    try {
      if (data.status === 'aktif') {
        if (role !== 'admin') {
          toast({ variant: "destructive", title: "Hanya Admin yang dapat mengaktifkan pelanggan" });
          return;
        }

        const pkg = packages?.find(p => p.id === data.packageId);
        const customerData = {
          cid: `CID${Date.now().toString().slice(-6)}`,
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
          toast({ title: "Data PSB Berhasil Diperbarui" });
        } else {
          await addDoc(collection(db, "psbRequests"), { ...data, createdAt: Date.now() });
          toast({ title: "Permintaan PSB Baru Berhasil Didaftarkan" });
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
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <UserPlus className="h-3.5 w-3.5 text-primary-400" />
              <span>Registrasi & Instalasi Baru</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Pasang Sambungan Baru (PSB)</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Kelola antrean permohonan pasang baru, survei lokasi, dan aktivasi langsung ke pelanggan resmi MT Network.
            </p>
          </div>

          <Button 
            onClick={() => { setEditingPSB(null); setIsDialogOpen(true); }}
            className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="mr-2 h-4 w-4" /> Input PSB Baru
          </Button>
        </div>
      </div>

      {/* Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        {[
          { label: "Total Permintaan", value: psbRequestsRaw?.length || 0, sub: "Antrean terdaftar", color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900/40" },
          { label: "Menunggu Aktivasi", value: psbRequestsRaw?.filter(p => p.status !== 'aktif')?.length || 0, sub: "Siap dijadwalkan", color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/40" },
          { label: "Katalog Paket Aktif", value: packages?.length || 0, sub: "Pilihan bandwidth", color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/40" },
        ].map((item, idx) => (
          <Card key={idx} className={cn("stat-card border", item.color)}>
            <CardContent className="p-4 md:p-5 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider opacity-80">{item.label}</p>
                <p className="text-2xl md:text-3xl font-black">{item.value}</p>
                <p className="text-[11px] font-medium opacity-75">{item.sub}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search Input Bar */}
      <div className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Cari berdasarkan nama, nomor telepon, alamat, atau SN modem..." 
            className="pl-10 h-11 border-none shadow-none focus-visible:ring-0 bg-transparent text-sm placeholder:text-slate-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Data Table */}
      <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden rounded-3xl">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <TableRow className="hover:bg-transparent">
                <TableHead className="py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Calon Pelanggan</TableHead>
                <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Paket Pilihan</TableHead>
                <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Perangkat / SN</TableHead>
                <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 text-center">Status</TableHead>
                <TableHead className="text-right pr-6 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Aksi & Aktivasi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {psbRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-16 text-center text-xs text-slate-400">
                    Tidak ada antrean permintaan PSB saat ini.
                  </TableCell>
                </TableRow>
              ) : (
                psbRequests.map((request) => (
                  <TableRow key={request.id} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                    <TableCell className="py-3.5 px-5">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{request.name}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Phone className="h-3 w-3 text-emerald-500" /> {request.phone || "-"}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="h-3 w-3 text-rose-500" /> {request.address || "-"}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline" className="font-bold text-primary-600 border-primary-200 bg-primary-50/50 rounded-lg px-2.5 py-1 text-xs">
                        {getPackageName(request.packageId)}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-300">
                      {request.modemSnMac || "-"}
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                        Menunggu Aktivasi
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1.5">
                        {role === 'admin' && (
                          <Button 
                            variant="default" 
                            size="sm"
                            className="h-8 px-3 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => { setEditingPSB(request); setIsDialogOpen(true); }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Aktivasi
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                          onClick={() => { setEditingPSB(request); setIsDialogOpen(true); }}
                        >
                          <Edit2 className="h-3.5 w-3.5 text-slate-600" />
                        </Button>
                        {role === 'admin' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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
        </ScrollArea>
      </Card>

      {/* Form Dialog for Input / Edit / Activation */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-xl p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-black">
              {editingPSB ? "Edit & Aktivasi Pelanggan PSB" : "Input Permintaan Sambungan Baru"}
            </DialogTitle>
            <p className="text-xs text-slate-500">Lengkapi formulir pendaftaran calon pelanggan MT Network.</p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold">Nama Lengkap Calon Pelanggan</Label>
                <Input name="name" defaultValue={editingPSB?.name} placeholder="Nama calon pelanggan" required className="h-11 rounded-xl text-xs" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Email</Label>
                <Input name="email" type="email" defaultValue={editingPSB?.email} placeholder="email@contoh.com" required className="h-11 rounded-xl text-xs" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Nomor Telepon / WhatsApp</Label>
                <Input name="phone" defaultValue={editingPSB?.phone} placeholder="08xxxxxxxxxx" required className="h-11 rounded-xl text-xs font-mono" />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold">Alamat Pemasangan</Label>
                <Input name="address" defaultValue={editingPSB?.address} placeholder="Alamat lengkap lokasi pemasangan" required className="h-11 rounded-xl text-xs" />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-bold">Serial Number (SN) / MAC Modem</Label>
                <Input name="modemSnMac" defaultValue={editingPSB?.modemSnMac} placeholder="Contoh: ZTEGC1234567 / 00:11:22:33:44:55" className="h-11 rounded-xl font-mono text-xs" />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Paket Internet Pilihan</Label>
                <Select name="packageId" defaultValue={editingPSB?.packageId}>
                  <SelectTrigger className="h-11 rounded-xl text-xs"><SelectValue placeholder="Pilih Paket Layanan" /></SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {packages?.map(p => (
                      <SelectItem key={p.id} value={p.id!}>
                        {p.name} - {formatRupiah(p.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Status PSB</Label>
                <Select name="status" defaultValue={editingPSB?.status || "pasif"} disabled={role !== 'admin'}>
                  <SelectTrigger className="h-11 rounded-xl text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="pasif">Pasif (Menunggu Pemasangan)</SelectItem>
                    <SelectItem value="aktif" className="text-emerald-600 font-bold">Aktif & Aktivasi ke Pelanggan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-xl h-11 text-xs">
                Batal
              </Button>
              <Button type="submit" className="bg-primary-600 hover:bg-primary-700 text-white rounded-xl h-11 text-xs font-bold px-6">
                {editingPSB?.status === 'aktif' ? "Simpan & Cetak Kontrak" : "Simpan Data Permintaan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Contract Dialog Modal */}
      <Dialog open={showContract} onOpenChange={setShowContract}>
        <DialogContent className="max-w-3xl p-6 rounded-3xl bg-white text-slate-900">
          <DialogHeader className="flex flex-row items-center justify-between no-print border-b pb-4">
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary-600" /> Surat Perjanjian Berlangganan Internet
            </DialogTitle>
            <div className="flex gap-2">
              <Button size="sm" onClick={handlePrintContract} className="bg-primary-600 hover:bg-primary-700 text-white font-bold h-9 rounded-xl text-xs">
                <Printer className="h-4 w-4 mr-1.5" /> Cetak Kontrak
              </Button>
            </div>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh] p-4 bg-white">
            <div id="contract-print-area" className="space-y-6 text-xs leading-relaxed max-w-2xl mx-auto">
              <div className="text-center border-b pb-4">
                <h2 className="text-lg font-black uppercase text-slate-900">MTNETWORK MANDIRI SOLUTION</h2>
                <p className="text-[11px] text-slate-500 font-medium">SURAT PERJANJIAN BERLANGGANAN LAYANAN INTERNET BROADBAND</p>
              </div>

              {activeContractData && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border">
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Nama Pelanggan:</span>
                      <span className="font-bold text-slate-900 text-sm">{activeContractData.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Telepon / WhatsApp:</span>
                      <span className="font-bold text-slate-900 font-mono">{activeContractData.phone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Alamat Pemasangan:</span>
                      <span className="font-medium text-slate-800">{activeContractData.address}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Paket Layanan:</span>
                      <span className="font-bold text-primary-600">{activeContractData.packageName}</span>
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
  );
}
