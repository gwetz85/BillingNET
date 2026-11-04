"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Lock, User as UserIcon, AlertCircle, UserPlus, LogIn, MonitorOff, ShieldCheck, Sparkles, Loader2, KeyRound } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

export default function LoginPage() {
  const { login, register, logout, deviceError } = useAuth()
  const { toast } = useToast()
  const [error, setError] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [isRegisterMode, setIsRegisterMode] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const rawUsername = formData.get("username") as string
    const username = rawUsername.trim().toLowerCase()
    const password = formData.get("password") as string

    try {
      if (isRegisterMode) {
        await register(username, password, "user")
        toast({ title: "Registrasi Berhasil", description: "Akun Anda telah dibuat dan Anda telah masuk." })
      } else {
        const email = username.includes("@") ? username : `${username}@mtnet.com`
        await login(email, password)
        toast({ title: "Login Berhasil", description: "Selamat datang di MTNET Online." })
      }
    } catch (err: any) {
      console.error(err)
      if (err.code === 'auth/invalid-email') {
        setError("Format username tidak valid. Pastikan tidak ada spasi atau karakter khusus.")
      } else if (isRegisterMode) {
        setError("Gagal mendaftar. Username mungkin sudah ada atau password terlalu lemah.")
      } else {
        setError("Username atau password salah. Pastikan akun sudah terdaftar.")
      }
    } finally {
      setIsLoading(false)
    }
  }

  if (deviceError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950">
        <Card className="w-full max-w-md border border-rose-500/30 bg-slate-900/90 text-white shadow-2xl backdrop-blur-xl rounded-3xl overflow-hidden p-6 md:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-16 w-16 rounded-3xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
              <MonitorOff className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-black text-rose-400">Akses Perangkat Terkunci</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {deviceError}
            </p>
            <p className="text-[11px] text-slate-400">
              Silakan hubungi Administrator MT Network untuk mereset Device ID akun Anda melalui menu Manajemen User.
            </p>
          </div>

          <Button 
            onClick={logout} 
            variant="outline" 
            className="w-full h-11 rounded-2xl bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-bold"
          >
            Kembali ke Halaman Login
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
      {/* Background soft ambient orbs */}
      <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-primary-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

      <Card className="w-full max-w-md border border-slate-200/80 dark:border-slate-800 shadow-2xl shadow-slate-200/50 dark:shadow-slate-950/50 rounded-3xl overflow-hidden bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-300">
        
        {/* Header Branding */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-8 text-white text-center space-y-3">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-2 shadow-lg mb-1 ring-4 ring-white/10">
            <img src="/icons/icon-192x192.png" alt="MT Network Logo" className="w-full h-full object-contain" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-black tracking-tight uppercase">MT NETWORK</h2>
            <p className="text-xs text-primary-200 font-semibold tracking-wide">MANDIRI SOLUTION • BILLING SYSTEM</p>
            <p className="text-[11px] text-slate-400">
              {isRegisterMode ? "Buat akun staf atau teknisi operasional baru" : "Masuk ke portal operasional & penagihan"}
            </p>
          </div>
        </div>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="p-6 sm:p-8 space-y-4">
            {error && (
              <Alert variant="destructive" className="bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 py-2.5 rounded-2xl">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs font-bold text-slate-700 dark:text-slate-300">Username</Label>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  id="username" 
                  name="username" 
                  placeholder="Masukkan username Anda..." 
                  className="pl-10 h-11 text-xs rounded-2xl border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50" 
                  required 
                />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-bold text-slate-700 dark:text-slate-300">Katasandi</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  id="password" 
                  name="password" 
                  type="password" 
                  placeholder="••••••••" 
                  className="pl-10 h-11 text-xs rounded-2xl border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50" 
                  required 
                />
              </div>
            </div>
          </CardContent>

          <CardFooter className="p-6 sm:p-8 pt-0 flex flex-col gap-3">
            <Button 
              type="submit" 
              className="w-full h-11 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-lg shadow-primary-900/20 transition-all hover:scale-[1.01] active:scale-[0.99]" 
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : isRegisterMode ? (
                <UserPlus className="mr-2 h-4 w-4" />
              ) : (
                <LogIn className="mr-2 h-4 w-4" />
              )}
              {isLoading ? "Memproses Autentikasi..." : (isRegisterMode ? "Daftar Akun Baru" : "Masuk ke Sistem")}
            </Button>
            
            <Button 
              type="button" 
              variant="ghost" 
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white h-9 rounded-xl" 
              onClick={() => {
                setIsRegisterMode(!isRegisterMode)
                setError("")
              }}
            >
              {isRegisterMode ? (
                <><LogIn className="mr-1.5 h-3.5 w-3.5" /> Sudah memiliki akun? Masuk</>
              ) : (
                <><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Belum punya akun? Daftar Akun</>
              )}
            </Button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
              <p className="text-[10px] text-slate-400 font-medium">
                Sistem Terlindungi Enkripsi Cloud Real-time MT Network
              </p>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
