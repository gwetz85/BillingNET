"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, addDoc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, Edit2, Wifi, Zap, Package, LayoutGrid, List, Sparkles } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"

const speedPresets = ["10 Mbps", "20 Mbps", "30 Mbps", "50 Mbps", "100 Mbps"];

export default function PackagesPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingPackage, setEditingPackage] = React.useState<any | null>(null);
  const [viewMode, setViewMode] = React.useState<"cards" | "table">("cards");
  const [selectedSpeed, setSelectedSpeed] = React.useState("");

  const packagesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(db, "servicePackages");
  }, [db, user]);
  const { data: packages, isLoading } = useCollection(packagesQuery);

  React.useEffect(() => {
    if (editingPackage) {
      setSelectedSpeed(editingPackage.speed || "");
    } else {
      setSelectedSpeed("");
    }
  }, [editingPackage]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      price: Number(formData.get("price")),
      speed: (formData.get("speed") as string) || selectedSpeed,
      description: formData.get("description") as string,
      updatedAt: Date.now()
    };

    try {
      if (editingPackage?.id) {
        await updateDoc(doc(db, "servicePackages", editingPackage.id), data);
        toast({ title: "Paket Berhasil Diperbarui" });
      } else {
        await addDoc(collection(db, "servicePackages"), { ...data, createdAt: Date.now() });
        toast({ title: "Paket Baru Berhasil Ditambahkan" });
      }
      setIsDialogOpen(false);
      setEditingPackage(null);
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal menyimpan paket" });
    }
  };

  const deletePackage = async (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus paket "${name}"? Pelanggan yang menggunakan paket ini mungkin terdampak.`)) {
      try {
        await deleteDoc(doc(db, "servicePackages", id));
        toast({ title: "Paket Telah Dihapus" });
      } catch (error) {
        toast({ variant: "destructive", title: "Gagal menghapus paket" });
      }
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <Package className="h-3.5 w-3.5 text-primary-400" />
              <span>Katalog Layanan & Bandwidth</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Paket Layanan Internet</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Kelola pilihan kecepatan bandwidth dan skema tarif bulanan untuk seluruh segmen pelanggan MT Network.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-white/10 backdrop-blur-md p-1 rounded-2xl border border-white/10">
              <button
                onClick={() => setViewMode("cards")}
                className={cn(
                  "p-2 rounded-xl text-xs font-bold transition-all",
                  viewMode === "cards" ? "bg-white text-slate-900 shadow-sm" : "text-white/70 hover:text-white"
                )}
                title="Tampilan Kartu"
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

            <Button 
              type="button" 
              className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              onClick={() => {
                setEditingPackage(null);
                setIsDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> Buat Paket Baru
            </Button>
          </div>
        </div>
      </div>

      {/* Package Content */}
      {viewMode === "cards" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages?.map((pkg) => (
            <div 
              key={pkg.id} 
              className="modern-card p-6 flex flex-col justify-between group hover:-translate-y-1 transition-all duration-200 relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800"
            >
              {/* Top Accent Strip */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-primary-600 to-indigo-600" />
              
              <div>
                <div className="flex items-center justify-between mb-3 pt-1">
                  <Badge className="bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800 font-black text-xs px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 fill-primary-600" /> {pkg.speed}
                  </Badge>
                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                      onClick={() => {
                        setEditingPackage(pkg);
                        setIsDialogOpen(true);
                      }}
                      title="Edit Paket"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      onClick={() => deletePackage(pkg.id!, pkg.name)}
                      title="Hapus Paket"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight group-hover:text-primary-600 transition-colors">
                  {pkg.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 min-h-[32px] leading-relaxed">
                  {pkg.description || "Layanan broadband internet berkecepatan tinggi tanpa batas kuota."}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tarif Bulanan</span>
                  <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                    {formatRupiah(Number(pkg.price || 0))}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">/ bulan</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden rounded-3xl">
          <ScrollArea className="w-full">
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Nama Paket</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Kecepatan</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Tarif Bulanan</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 max-w-xs">Deskripsi</TableHead>
                  <TableHead className="text-right pr-6 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packages?.map((pkg) => (
                  <TableRow key={pkg.id} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                    <TableCell className="py-3.5 px-5 font-bold text-sm text-slate-900 dark:text-white">{pkg.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-bold text-primary-600 border-primary-200 bg-primary-50/50 rounded-lg px-2.5 py-0.5 text-xs">
                        <Zap className="h-3 w-3 mr-1 fill-primary-600" /> {pkg.speed}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono font-black text-sm text-slate-800 dark:text-slate-200">
                      {formatRupiah(Number(pkg.price || 0))}
                    </TableCell>
                    <TableCell className="text-slate-500 max-w-xs truncate text-xs">{pkg.description || "-"}</TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-xl"
                          onClick={() => {
                            setEditingPackage(pkg);
                            setIsDialogOpen(true);
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-xl text-rose-500 hover:bg-rose-50"
                          onClick={() => deletePackage(pkg.id!, pkg.name)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </Card>
      )}

      {/* Package Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-black">
              {editingPackage ? "Edit Konfigurasi Paket" : "Tambah Paket Internet"}
            </DialogTitle>
            <p className="text-xs text-slate-500">
              Konfigurasikan nama paket, bandwidth download/upload, dan harga langganan per bulan.
            </p>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-bold">Nama Paket</Label>
              <Input 
                id="name" 
                name="name" 
                defaultValue={editingPackage?.name} 
                required 
                placeholder="Contoh: Paket Home Ultra 20 Mbps" 
                className="h-11 rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="price" className="text-xs font-bold">Tarif Bulanan (Rp)</Label>
                <Input 
                  id="price" 
                  name="price" 
                  type="number" 
                  defaultValue={editingPackage?.price} 
                  required 
                  placeholder="150000" 
                  className="h-11 rounded-xl font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="speed" className="text-xs font-bold">Kecepatan</Label>
                <Input 
                  id="speed" 
                  name="speed" 
                  value={selectedSpeed}
                  onChange={(e) => setSelectedSpeed(e.target.value)}
                  required 
                  placeholder="Contoh: 20 Mbps" 
                  className="h-11 rounded-xl font-bold text-primary-600 text-xs"
                />
              </div>
            </div>

            {/* Speed presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pilihan Cepat Kecepatan:</span>
              <div className="flex flex-wrap gap-1.5">
                {speedPresets.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSelectedSpeed(preset)}
                    className={cn(
                      "text-xs px-2.5 py-1 rounded-lg font-semibold border transition-all",
                      selectedSpeed === preset 
                        ? "bg-primary-600 text-white border-primary-600" 
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary-500"
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-bold">Deskripsi Layanan</Label>
              <Input 
                id="description" 
                name="description" 
                defaultValue={editingPackage?.description} 
                placeholder="Contoh: Cocok untuk streaming 4K & gaming tanpa lag" 
                className="h-11 rounded-xl text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-xl h-11 text-xs">
                Batal
              </Button>
              <Button type="submit" className="bg-primary-600 hover:bg-primary-700 text-white rounded-xl h-11 text-xs font-bold px-6">
                {editingPackage ? "Simpan Perubahan" : "Terbitkan Paket"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
