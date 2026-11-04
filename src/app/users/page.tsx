"use client"

import * as React from "react"
import { useFirestore, useCollection, useMemoFirebase, useUser as useFirebaseUser } from "@/firebase"
import { collection, doc, deleteDoc, updateDoc, query, orderBy } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  Plus, 
  Trash2, 
  UserPlus, 
  UsersRound, 
  ShieldCheck, 
  AlertCircle, 
  Edit2, 
  Shield, 
  Unlock, 
  UserCircle, 
  Lock,
  Smartphone,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth, UserRole } from "@/hooks/use-auth"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

export default function UsersManagementPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user: currentUser } = useFirebaseUser();
  const { role: currentUserRole, register, isLoading: isAuthLoading } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isEditUserDialogOpen, setIsEditUserDialogOpen] = React.useState(false);
  const [isRegistering, setIsRegistering] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<any | null>(null);
  const [visiblePasswords, setVisiblePasswords] = React.useState<Record<string, boolean>>({});

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const usersQuery = useMemoFirebase(() => {
    if (!currentUser || currentUserRole !== 'admin') return null;
    return collection(db, "users");
  }, [db, currentUser, currentUserRole]);
  
  const { data: usersRaw, isLoading: usersLoading } = useCollection(usersQuery);

  const users = React.useMemo(() => {
    if (!usersRaw) return [];
    return [...usersRaw].sort((a, b) => String(a?.username || '').localeCompare(String(b?.username || '')));
  }, [usersRaw]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsRegistering(true);
    const formData = new FormData(e.currentTarget);
    const username = (formData.get("username") as string).trim().toLowerCase();
    const password = formData.get("password") as string;
    const role = formData.get("role") as UserRole;
    
    try {
      await register(username, password, role);
      toast({ title: "User Berhasil Didaftarkan", description: `Akun ${username} siap digunakan.` });
      setIsDialogOpen(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Gagal mendaftarkan user", description: error.message });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingUser) return;
    
    const formData = new FormData(e.currentTarget);
    const newRole = formData.get("role") as UserRole;
    const newUsername = (formData.get("username") as string).trim().toLowerCase();
    const newPassword = formData.get("password") as string;

    try {
      await updateDoc(doc(db, "users", editingUser.id), { 
        role: newRole,
        username: newUsername,
        password: newPassword,
        updatedAt: Date.now()
      });
      toast({ title: "Data User Diperbarui", description: "Perubahan informasi berhasil disimpan." });
      setIsEditUserDialogOpen(false);
      setEditingUser(null);
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal memperbarui user" });
    }
  };

  const resetDeviceId = async (userId: string, username: string) => {
    try {
      await updateDoc(doc(db, "users", userId), { deviceId: null });
      toast({ 
        title: "Kunci Perangkat Direset", 
        description: `Akun ${username} sekarang dapat login dari perangkat atau browser baru.` 
      });
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal reset perangkat" });
    }
  };

  const deleteUser = async (id: string, username: string) => {
    if (confirm(`Hapus akses untuk user "${username}"? Tindakan ini bersifat permanen.`)) {
      try {
        await deleteDoc(doc(db, "users", id));
        toast({ title: "Akun Pengguna Dihapus" });
      } catch (error) {
        toast({ variant: "destructive", title: "Gagal menghapus user" });
      }
    }
  };

  const stats = React.useMemo(() => {
    if (!users) return { total: 0, admin: 0, staff: 0, lockedDevices: 0 };
    return {
      total: users.length,
      admin: users.filter(u => u.role === 'admin').length,
      staff: users.filter(u => u.role !== 'admin').length,
      lockedDevices: users.filter(u => !!u.deviceId).length,
    };
  }, [users]);

  if (isAuthLoading) {
    return (
      <div className="flex h-96 items-center justify-center text-slate-500 font-medium space-x-2">
        <div className="h-5 w-5 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <span>Memverifikasi Otoritas Keamanan Administrator...</span>
      </div>
    );
  }

  if (currentUserRole !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] text-center space-y-4 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="h-16 w-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 dark:text-white">Akses Terbatas: Administrator Only</h2>
        <p className="text-xs text-slate-500 max-w-sm">
          Menu Manajemen User dan Perizinan Perangkat hanya dapat diakses oleh akun dengan wewenang Administrator MT Network.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <KeyRound className="h-3.5 w-3.5 text-primary-400" />
              <span>Otorisasi & Manajemen Akun Karyawan</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Manajemen User & Hak Akses</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Kontrol kredensial karyawan, atur role hak akses (Admin, Staff, Teknisi), dan kelola sistem penguncian perangkat (Device Lock).
            </p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm shadow-lg shadow-primary-900/30 transition-all hover:scale-[1.02] active:scale-[0.98]">
                <UserPlus className="mr-2 h-4 w-4" /> Tambah User Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md p-6 rounded-3xl">
              <DialogHeader className="space-y-1">
                <DialogTitle className="text-xl font-black">Registrasi Akun Baru</DialogTitle>
                <p className="text-xs text-slate-500">Buat username dan role kerja untuk staf operasional atau teknisi.</p>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
                    Catatan: Mendaftarkan user baru pada browser ini akan langsung mengalihkan sesi aktif ke akun yang baru dibuat.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Username</Label>
                  <Input 
                    name="username" 
                    required 
                    placeholder="contoh: agus_teknisi atau kasir_pusat" 
                    className="h-11 rounded-xl text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Katasandi</Label>
                  <Input 
                    name="password" 
                    type="password" 
                    required 
                    placeholder="Minimal 6 karakter" 
                    minLength={6}
                    className="h-11 rounded-xl text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Role & Wewenang</Label>
                  <Select name="role" defaultValue="staff">
                    <SelectTrigger className="h-11 rounded-xl text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="admin">Administrator (Akses Penuh Seluruh Menu)</SelectItem>
                      <SelectItem value="staff">Staff Operasional (Kasir & Tagihan)</SelectItem>
                      <SelectItem value="teknisi">Teknisi (Menu Teknisi & Gangguan Lapangan)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <DialogFooter className="pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-xl h-11 text-xs">
                    Batal
                  </Button>
                  <Button type="submit" disabled={isRegistering} className="bg-primary-600 hover:bg-primary-700 text-white rounded-xl h-11 text-xs font-bold px-6">
                    {isRegistering ? "Membuat Akun..." : "Daftarkan Sekarang"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[
          { label: "Total Pengguna", value: stats.total, sub: "Akun terdaftar", icon: UsersRound, bg: "bg-blue-50/80 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/40" },
          { label: "Administrator", value: stats.admin, sub: "Hak akses penuh", icon: Shield, bg: "bg-primary-50/80 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 border-primary-100 dark:border-primary-900/40" },
          { label: "Staff & Teknisi", value: stats.staff, sub: "Operasional lapangan", icon: UserCircle, bg: "bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40" },
          { label: "Perangkat Terkunci", value: stats.lockedDevices, sub: "Aman dengan Device ID", icon: Smartphone, bg: "bg-purple-50/80 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-900/40" },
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

      {/* Main Table Card */}
      <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden rounded-3xl">
        <ScrollArea className="w-full">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800">
              <TableRow className="hover:bg-transparent">
                <TableHead className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Identitas Pengguna</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Hak Akses Role</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Katasandi</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Keamanan Perangkat</TableHead>
                <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-right pr-6">Aksi Kelola</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((u) => {
                const isRootAccount = u.id === 'EdUhRV3odgO5TTzVMPSBAsMFaNP2';
                const roleUpper = (u.role as string || "STAFF").toUpperCase();
                const isPasswordShown = !!visiblePasswords[u.id];

                return (
                  <TableRow key={u.id} className="modern-table-row border-b border-slate-100 dark:border-slate-800/60">
                    <TableCell className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "h-10 w-10 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 border",
                          roleUpper === 'ADMIN' ? "bg-primary-50 dark:bg-primary-950/50 text-primary-600 border-primary-200" :
                          roleUpper === 'TEKNISI' ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600 border-amber-200" :
                          "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 border-emerald-200"
                        )}>
                          {u.username?.charAt(0).toUpperCase() || "U"}
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                            {u.username}
                            {isRootAccount && (
                              <span title="Akun Super Root">
                                <Shield className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">UID: {u.id?.substring(0, 10)}...</p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      <Badge className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                        roleUpper === 'ADMIN' 
                          ? "bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800" 
                          : roleUpper === 'TEKNISI'
                          ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                          : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                      )}>
                        {roleUpper}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2 font-mono text-xs text-slate-700 dark:text-slate-300">
                        <span>{isPasswordShown ? (u.password || "N/A") : "••••••••"}</span>
                        {u.password && (
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(u.id)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            title={isPasswordShown ? "Sembunyikan" : "Tampilkan"}
                          >
                            {isPasswordShown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-center">
                      {roleUpper === 'ADMIN' ? (
                        <span className="text-[11px] text-slate-400 font-medium italic">Multi-Perangkat (Bypass)</span>
                      ) : (
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-bold",
                            u.deviceId 
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800" 
                              : "bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"
                          )}
                        >
                          <Smartphone className="h-3 w-3 mr-1" />
                          {u.deviceId ? "Terkunci Perangkat" : "Bebas Perangkat"}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-1.5">
                        {!isRootAccount ? (
                          <>
                            {u.deviceId && roleUpper !== 'ADMIN' && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 rounded-xl text-emerald-600 hover:bg-emerald-50" 
                                title="Reset Kunci Perangkat (Izinkan Perangkat Baru)" 
                                onClick={() => resetDeviceId(u.id!, u.username)}
                              >
                                <Unlock className="h-4 w-4" />
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl text-primary-600 hover:bg-primary-50" 
                              title="Edit Kredensial User" 
                              onClick={() => { setEditingUser(u); setIsEditUserDialogOpen(true); }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-xl text-rose-500 hover:bg-rose-50" 
                              title="Hapus Akun Permanen" 
                              onClick={() => deleteUser(u.id!, u.username)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Badge variant="outline" className="text-[10px] font-bold border-amber-300 text-amber-600 bg-amber-50/50">
                            Super Root
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {(!users || users.length === 0) && !usersLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-16 text-slate-400 text-xs font-medium">
                    Belum ada user staf tambahan terdaftar selain akun super admin utama.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditUserDialogOpen} onOpenChange={setIsEditUserDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-black">Edit Profil: {editingUser?.username}</DialogTitle>
            <p className="text-xs text-slate-500">Perbarui username, katasandi, atau role operasional staf.</p>
          </DialogHeader>

          <form onSubmit={handleUpdateUser} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Username</Label>
              <div className="relative">
                <UserCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  name="username" 
                  defaultValue={editingUser?.username} 
                  className="pl-10 h-11 rounded-xl text-xs" 
                  required 
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Katasandi Baru</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  name="password" 
                  defaultValue={editingUser?.password} 
                  className="pl-10 h-11 rounded-xl text-xs font-mono" 
                  required 
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Role Hak Akses</Label>
              <Select name="role" defaultValue={editingUser?.role || "staff"}>
                <SelectTrigger className="h-11 rounded-xl text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="admin">Administrator (Akses Penuh)</SelectItem>
                  <SelectItem value="staff">Staff Operasional</SelectItem>
                  <SelectItem value="teknisi">Teknisi Lapangan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsEditUserDialogOpen(false)} className="rounded-xl h-11 text-xs">
                Batal
              </Button>
              <Button type="submit" className="bg-primary-600 hover:bg-primary-700 text-white rounded-xl h-11 text-xs font-bold px-6">
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
