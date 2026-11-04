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
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { formatRupiah } from "@/lib/format"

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
        toast({ title: "Paket berhasil diperbarui" });
      } else {
        await addDoc(collection(db, "servicePackages"), { ...data, createdAt: Date.now() });
        toast({ title: "Paket baru berhasil ditambahkan" });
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
        toast({ title: "Paket telah dihapus" });
      } catch (error) {
        toast({ variant: "destructive", title: "Gagal menghapus paket" });
      }
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-300">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Package className="h-5 w-5" />
            </div>
            Paket Layanan Internet
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola pilihan kecepatan bandwidth dan skema tarif bulanan untuk pelanggan Anda.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle View Mode */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-border/80">
            <button
              onClick={() => setViewMode("cards")}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "cards" ? "bg-white dark:bg-slate-900 text-primary shadow-sm" : "text-slate-500"
              }`}
              title="Tampilan Kartu"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "table" ? "bg-white dark:bg-slate-900 text-primary shadow-sm" : "text-slate-500"
              }`}
              title="Tampilan Tabel"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                type="button" 
                className="h-11 px-5 rounded-xl font-bold bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
                onClick={() => setEditingPackage(null)}
              >
                <Plus className="mr-1.5 h-4 w-4" /> Buat Paket Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md p-0 overflow-hidden border-none shadow-2xl rounded-2xl bg-white dark:bg-slate-900">
              <DialogHeader className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
                <DialogTitle className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-white">
                  <Wifi className="h-5 w-5" />
                  {editingPackage ? "Edit Konfigurasi Paket" : "Tambah Paket Internet"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-slate-500">Nama Paket</Label>
                  <Input 
                    id="name" 
                    name="name" 
                    defaultValue={editingPackage?.name} 
                    required 
                    placeholder="Contoh: Paket Home Ultra 20 Mbps" 
                    className="h-11 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="price" className="text-xs font-bold uppercase tracking-wider text-slate-500">Tarif Bulanan (Rp)</Label>
                    <Input 
                      id="price" 
                      name="price" 
                      type="number" 
                      defaultValue={editingPackage?.price} 
                      required 
                      placeholder="150000" 
                      className="h-11 rounded-xl font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="speed" className="text-xs font-bold uppercase tracking-wider text-slate-500">Kecepatan</Label>
                    <Input 
                      id="speed" 
                      name="speed" 
                      value={selectedSpeed}
                      onChange={(e) => setSelectedSpeed(e.target.value)}
                      required 
                      placeholder="Contoh: 20 Mbps" 
                      className="h-11 rounded-xl font-bold text-primary"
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
                        className={`text-xs px-2.5 py-1 rounded-lg font-semibold border transition-all ${
                          selectedSpeed === preset 
                            ? "bg-primary text-white border-primary" 
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description" className="text-xs font-bold uppercase tracking-wider text-slate-500">Deskripsi Layanan</Label>
                  <Input 
                    id="description" 
                    name="description" 
                    defaultValue={editingPackage?.description} 
                    placeholder="Contoh: Cocok untuk streaming 4K & gaming" 
                    className="h-11 rounded-xl"
                  />
                </div>

                <DialogFooter className="pt-2">
                  <Button type="submit" className="w-full h-11 rounded-xl font-bold bg-primary hover:bg-primary/90 text-white shadow-md">
                    {editingPackage ? "Simpan Perubahan" : "Terbitkan Paket"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Package Content */}
      {viewMode === "cards" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages?.map((pkg) => (
            <div 
              key={pkg.id} 
              className="modern-card p-6 flex flex-col justify-between group hover:-translate-y-1 transition-all duration-200 relative overflow-hidden"
            >
              {/* Top Accent Strip */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-indigo-600" />
              
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Badge className="bg-primary/10 text-primary border-primary/20 font-black text-xs px-2.5 py-1 rounded-lg flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 fill-primary" /> {pkg.speed}
                  </Badge>
                  <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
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
                      className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      onClick={() => deletePackage(pkg.id!, pkg.name)}
                      title="Hapus Paket"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight group-hover:text-primary transition-colors">
                  {pkg.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 min-h-[32px]">
                  {pkg.description || "Layanan broadband internet berkecepatan tinggi tanpa batas kuota."}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-border/80 flex items-baseline justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tarif Bulanan</span>
                  <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
                    {formatRupiah(Number(pkg.price || 0))}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-400">/ bulan</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="modern-card overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-900/60 border-b border-border/80">
                <TableRow>
                  <TableHead className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-slate-500">Nama Paket</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Kecepatan</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500">Harga Bulanan</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-slate-500 max-w-xs">Deskripsi</TableHead>
                  <TableHead className="text-right px-6 text-xs font-bold uppercase tracking-wider text-slate-500">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packages?.map((pkg) => (
                  <TableRow key={pkg.id} className="modern-table-row">
                    <TableCell className="py-4 px-6 font-bold text-slate-900 dark:text-white">{pkg.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-bold text-primary border-primary/20 bg-primary/5 rounded-lg px-2 py-0.5">
                        <Zap className="h-3 w-3 mr-1 fill-primary" /> {pkg.speed}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {formatRupiah(Number(pkg.price || 0))}
                    </TableCell>
                    <TableCell className="text-slate-500 max-w-xs truncate text-xs">{pkg.description || "-"}</TableCell>
                    <TableCell className="text-right px-6">
                      <div className="flex justify-end gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-lg"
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
                          className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50"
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
          </div>
        </div>
      )}
    </div>
  )
}
