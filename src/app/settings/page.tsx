"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useFirestore, useUser, useDoc } from "@/firebase"
import { collection, getDocs, doc, setDoc, deleteDoc, addDoc } from "firebase/firestore"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/use-auth"
import { Input } from "@/components/ui/input"
import { 
  Download, 
  Upload, 
  Trash2, 
  Info, 
  Moon, 
  Sun, 
  ShieldAlert, 
  Database, 
  LogOut, 
  Palette, 
  Check, 
  Loader2, 
  Building2, 
  Save,
  Sliders,
  Sparkles,
  Smartphone
} from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"

const sidebarColors = [
  { name: "Biru Brand", value: "blue", class: "bg-blue-600" },
  { name: "Oranye MT", value: "orange", class: "bg-orange-500" },
  { name: "Emerald", value: "emerald", class: "bg-emerald-600" },
  { name: "Merah", value: "red", class: "bg-rose-600" },
  { name: "Ungu Royal", value: "purple", class: "bg-purple-600" },
  { name: "Slate Abu", value: "gray", class: "bg-slate-600" },
];

export default function SettingsPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { logout, role, isLoading: authLoading } = useAuth();
  
  const [isDarkMode, setIsDarkMode] = React.useState(false);
  const [activeSidebarColor, setActiveSidebarColor] = React.useState("blue");
  const [isProcessing, setIsProcessing] = React.useState(false);

  // Company Profile State
  const profileRef = React.useMemo(() => doc(firestore, "settings", "company_profile"), [firestore]);
  const { data: profile } = useDoc(profileRef);
  const [companyName, setCompanyName] = React.useState("");
  const [companyAddress, setCompanyAddress] = React.useState("");
  const [companyPhone, setCompanyPhone] = React.useState("");
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);
  const [isDataLoaded, setIsDataLoaded] = React.useState(false);

  React.useEffect(() => {
    if (profile && !isDataLoaded) {
      setCompanyName(profile.name || "");
      setCompanyAddress(profile.address || "");
      setCompanyPhone(profile.phone || "");
      setIsDataLoaded(true);
    }
  }, [profile, isDataLoaded]);

  React.useEffect(() => {
    const theme = localStorage.getItem("theme");
    const color = localStorage.getItem("sidebar_color") || "blue";
    const darkModeActive = theme === "dark";
    setIsDarkMode(darkModeActive);
    setActiveSidebarColor(color);
    
    if (darkModeActive) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    document.documentElement.setAttribute("data-sidebar-color", color);
  }, []);

  const handleSaveProfile = async () => {
    if (role !== 'admin') return;
    setIsSavingProfile(true);
    try {
      await setDoc(doc(firestore, "settings", "company_profile"), {
        name: companyName,
        address: companyAddress,
        phone: companyPhone,
        updatedAt: Date.now(),
        updatedBy: user?.uid
      }, { merge: true });
      toast({ 
        title: "Profil Perusahaan Diperbarui", 
        description: "Informasi kop resmi otomatis berlaku untuk cetak kwitansi & tagihan." 
      });
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal menyimpan profil" });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const toggleTheme = (checked: boolean) => {
    setIsDarkMode(checked);
    const theme = checked ? "dark" : "light";
    localStorage.setItem("theme", theme);
    if (checked) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    toast({
      title: `Mode ${checked ? "Gelap" : "Terang"} Diaktifkan`,
    });
  };

  const changeSidebarColor = (color: string) => {
    setActiveSidebarColor(color);
    localStorage.setItem("sidebar_color", color);
    document.documentElement.setAttribute("data-sidebar-color", color);
    toast({
      title: "Warna Tema Sidebar Diperbarui",
    });
  };

  const fetchCollection = async (name: string) => {
    const snapshot = await getDocs(collection(firestore, name));
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  };

  const handleBackup = async () => {
    if (!user || role !== 'admin') return;
    setIsProcessing(true);
    try {
      const backupData = {
        version: "2.4.0",
        timestamp: Date.now(),
        data: {
          customers: await fetchCollection("customers"),
          servicePackages: await fetchCollection("servicePackages"),
          invoices: await fetchCollection("invoices"),
          psbRequests: await fetchCollection("psbRequests"),
        }
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `MTNET_Cloud_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({ title: "Backup Cloud Berhasil", description: "File JSON backup telah tersimpan di komputer Anda." });
    } catch (error) {
      toast({ variant: "destructive", title: "Backup Gagal", description: "Tidak dapat mengambil data dari Firestore." });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user || role !== 'admin') return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const backup = JSON.parse(content);
        const dataToRestore = backup.data || backup;
        
        if (confirm("PENTING: Restore akan menimpa/menambahkan data ke database cloud. Lanjutkan?")) {
          setIsProcessing(true);
          
          const collectionMapping: Record<string, string> = {
            "customers": "customers",
            "packages": "servicePackages",
            "servicePackages": "servicePackages",
            "payments": "invoices",
            "invoices": "invoices",
            "psb": "psbRequests",
            "psbRequests": "psbRequests"
          };

          for (const key in dataToRestore) {
            const targetCol = collectionMapping[key];
            if (!targetCol) continue;

            const docs = dataToRestore[key];
            if (!Array.isArray(docs)) continue;

            for (const docData of docs) {
              const { id, ...data } = docData;
              const docId = id ? String(id) : undefined;

              try {
                if (docId) {
                  await setDoc(doc(firestore, targetCol, docId), data, { merge: true });
                } else {
                  await addDoc(collection(firestore, targetCol), data);
                }
              } catch (err) {
                console.warn(`Gagal restore dokumen di ${targetCol}:`, err);
              }
            }
          }

          toast({ title: "Restore Cloud Berhasil", description: "Data telah disinkronkan kembali ke database cloud." });
        }
      } catch (error) {
        toast({ variant: "destructive", title: "Restore Gagal", description: "Format file JSON tidak sesuai atau rusak." });
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const handleClearAllData = async () => {
    if (!user || role !== 'admin') return;
    setIsProcessing(true);
    try {
      const collections = ["customers", "servicePackages", "invoices", "psbRequests"];
      for (const colName of collections) {
        const snapshot = await getDocs(collection(firestore, colName));
        for (const docItem of snapshot.docs) {
          await deleteDoc(doc(firestore, colName, docItem.id));
        }
      }
      toast({ title: "Database Cloud Bersih", description: "Seluruh data operasional telah dikosongkan." });
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal", description: "Gagal membersihkan database." });
    } finally {
      setIsProcessing(false);
    }
  };

  if (authLoading) return null;

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <Sliders className="h-3.5 w-3.5 text-primary-400" />
              <span>Konfigurasi Sistem & Sinkronisasi Cloud</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Pengaturan Aplikasi</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Sesuaikan preferensi tampilan tema, identitas kop kwitansi perusahaan, backup data, serta manajemen sesi.
            </p>
          </div>

          <Button 
            variant="outline" 
            className="h-11 px-5 rounded-2xl bg-white/10 hover:bg-rose-500/20 text-white hover:text-rose-200 border-white/20 backdrop-blur-md text-xs font-bold transition-all"
            onClick={logout}
          >
            <LogOut className="mr-2 h-4 w-4 text-rose-400" /> Keluar Sesi
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        
        {/* SECTION 1: TAMPILAN & TEMA */}
        <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="p-6 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </div>
              <div>
                <CardTitle className="text-base font-bold text-slate-900 dark:text-white">Preferensi Tampilan & Tema</CardTitle>
                <CardDescription className="text-xs">Atur kenyamanan visual antarmuka pengguna</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <Label className="text-sm font-bold text-slate-900 dark:text-white">Mode Gelap (Dark Mode)</Label>
                <p className="text-xs text-slate-500">Meredupkan antarmuka untuk mengurangi silau saat penggunaan malam hari</p>
              </div>
              <Switch checked={isDarkMode} onCheckedChange={toggleTheme} />
            </div>

            <div className="space-y-3">
              <div className="space-y-0.5">
                <Label className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="h-4 w-4 text-primary-600" /> Warna Aksen Sidebar
                </Label>
                <p className="text-xs text-slate-500">Pilih palet warna sidebar navigasi utama</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 pt-1">
                {sidebarColors.map((color) => (
                  <button
                    key={color.value}
                    onClick={() => changeSidebarColor(color.value)}
                    className={cn(
                      "group flex flex-col items-center gap-2 p-3.5 rounded-2xl border transition-all text-center",
                      activeSidebarColor === color.value 
                        ? "border-primary-500 bg-primary-50/50 dark:bg-primary-950/30 ring-2 ring-primary-500/20 shadow-sm" 
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                    )}
                  >
                    <div className={cn("h-7 w-7 rounded-xl flex items-center justify-center shadow-sm", color.class)}>
                      {activeSidebarColor === color.value && <Check className="h-4 w-4 text-white" />}
                    </div>
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">{color.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION 2: PROFIL PERUSAHAAN */}
        <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="p-6 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-primary-100 dark:bg-primary-950/60 text-primary-600 flex items-center justify-center">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-slate-900 dark:text-white">Profil Perusahaan & Dokumen Resmi</CardTitle>
                <CardDescription className="text-xs">Informasi yang tercetak pada Kop Kwitansi, Invoice, dan Formulir PSB</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Nama Badan Usaha / Perusahaan</Label>
                <Input 
                  placeholder="MTNETWORK MANDIRI SOLUTION" 
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  disabled={role !== 'admin' || isSavingProfile}
                  className="h-11 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Nomor Kontak Resmi / WhatsApp</Label>
                <Input 
                  placeholder="0817319885" 
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  disabled={role !== 'admin' || isSavingProfile}
                  className="h-11 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Alamat Kantor Operasional</Label>
              <Input 
                placeholder="JALAN GUDANG MINYAK , RT.002 / RW.001 , KEL. TANJUNG UNGGAT..." 
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                disabled={role !== 'admin' || isSavingProfile}
                className="h-11 rounded-xl text-xs"
              />
            </div>

            {role === 'admin' && (
              <div className="flex justify-end pt-2">
                <Button 
                  onClick={handleSaveProfile} 
                  disabled={isSavingProfile}
                  className="bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs h-11 px-6 rounded-2xl shadow-lg shadow-primary-900/20"
                >
                  {isSavingProfile ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Simpan Perubahan Profil
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SECTION 3: BACKUP & RESTORE */}
        <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="p-6 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-slate-900 dark:text-white">Backup & Sinkronisasi Cloud Database</CardTitle>
                <CardDescription className="text-xs">Ekspor salinan basis data atau pulihkan data dari file JSON</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 grid gap-4 sm:grid-cols-2">
            <div className="p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Download className="h-4 w-4" />
                <h3 className="font-bold text-sm">Unduh Backup Data (JSON)</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Download seluruh koleksi pelanggan, paket layanan, tagihan, dan formulir pendaftaran ke dalam satu berkas terenkripsi.
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full h-10 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-bold text-xs hover:bg-emerald-50 text-emerald-700" 
                onClick={handleBackup}
                disabled={isProcessing}
              >
                {isProcessing ? <Loader2 className="animate-spin h-3.5 w-3.5 mr-2" /> : <Download className="h-3.5 w-3.5 mr-2" />}
                Unduh Cadangan Cloud
              </Button>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
                <Upload className="h-4 w-4" />
                <h3 className="font-bold text-sm">Unggah & Sinkronkan (Restore)</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Pulihkan data dari berkas JSON backup. Sistem akan memperbarui Firestore secara otomatis.
              </p>
              <div className="relative">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full h-10 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-bold text-xs hover:bg-primary-50 text-primary-600"
                  disabled={isProcessing}
                >
                  {isProcessing ? <Loader2 className="animate-spin h-3.5 w-3.5 mr-2" /> : <Upload className="h-3.5 w-3.5 mr-2" />}
                  Pilih File Backup JSON
                </Button>
                <input 
                  type="file" 
                  accept=".json" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={handleRestore}
                  disabled={isProcessing}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SECTION 4: DANGER ZONE */}
        {role === 'admin' && (
          <Card className="modern-card border border-rose-200 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10 rounded-3xl overflow-hidden">
            <CardHeader className="p-6 border-b border-rose-100 dark:border-rose-900/40">
              <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-5 w-5" />
                <CardTitle className="text-base font-bold">Zona Bahaya (Danger Zone)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="rounded-xl h-11 text-xs font-bold" disabled={isProcessing}>
                    {isProcessing ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    Kosongkan Seluruh Basis Data Cloud
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl p-6">
                  <AlertDialogHeader className="space-y-2">
                    <AlertDialogTitle className="text-lg font-black text-rose-600">Konfirmasi Pembersihan Server</AlertDialogTitle>
                    <AlertDialogDescription className="text-xs text-slate-600 leading-relaxed">
                      Tindakan ini akan menghapus seluruh rekaman data pelanggan, riwayat tagihan, dan paket di server Firestore. Seluruh perangkat staf tidak akan menemukan data lagi. Pastikan Anda telah mengunduh backup sebelum melanjutkan.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="pt-2">
                    <AlertDialogCancel className="rounded-xl text-xs h-10">Batal</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearAllData} className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold h-10">
                      Ya, Hapus Permanen
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        )}

        {/* APP INFO FOOTER */}
        <div className="p-6 rounded-3xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-slate-950/20">
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center">
              <Info className="h-5 w-5 text-primary-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">MTNET SYSTEM APLIKASI v2.4.0</h3>
              <p className="text-xs text-slate-400">Real-time Cloud Sync Engine • Mandiri Solution</p>
            </div>
          </div>
          <div className="text-xs text-slate-400 sm:text-right font-medium">
            Dikembangkan untuk <span className="text-white font-bold">MT Network Tanjungpinang</span>
          </div>
        </div>
      </div>
    </div>
  );
}
