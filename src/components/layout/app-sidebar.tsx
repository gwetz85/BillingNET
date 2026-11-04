"use client"

import * as React from "react"
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  CreditCard, 
  Settings, 
  ShieldAlert, 
  LogOut, 
  UserPlus, 
  UserX, 
  Wrench, 
  UsersRound, 
  FileText,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  Headphones
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Badge } from "@/components/ui/badge"

interface NavItem {
  title: string
  url: string
  icon: React.ElementType
  badge?: string
  badgeVariant?: "default" | "destructive" | "outline" | "secondary"
}

interface NavSection {
  label: string
  items: NavItem[]
}

export function AppSidebar() {
  const pathname = usePathname()
  const { role, username, logout } = useAuth()

  if (pathname === "/login") return null

  const navSections: NavSection[] = [
    {
      label: "Utama & Pelanggan",
      items: [
        { title: "Dashboard", url: "/", icon: LayoutDashboard },
        { title: "Data Pelanggan", url: "/customers", icon: Users },
        { title: "Pasang Baru (PSB)", url: "/psb", icon: UserPlus },
        { title: "User Terisolir", url: "/isolated", icon: ShieldAlert },
        { title: "User Nonaktif", url: "/inactive", icon: UserX },
      ]
    },
    {
      label: "Keuangan & Billing",
      items: [
        { title: "Daftar Tagihan", url: "/billing", icon: FileText },
        { title: "Pembayaran", url: "/payments", icon: CreditCard },
        { title: "Paket Layanan", url: "/packages", icon: Package },
      ]
    },
    {
      label: "Teknis & Layanan",
      items: [
        { title: "Laporan Gangguan", url: "/issues", icon: AlertCircle },
        { title: "Menu Teknisi", url: "/technician", icon: Wrench },
      ]
    }
  ]

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300">
      {/* Brand Header */}
      <SidebarHeader className="border-b border-white/10 p-4">
        <Link href="/" className="flex items-center gap-3 group px-1">
          <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-white p-1 shadow-md shadow-black/20 border border-white/20 group-hover:scale-105 transition-transform duration-200">
            <img src="/icons/icon-192x192.png" alt="MT Network" className="w-full h-full object-contain" />
          </div>
          <div className="flex flex-col leading-tight overflow-hidden">
            <span className="font-black text-sm tracking-tight uppercase text-white truncate">
              MTNET SYSTEM
            </span>
            <span className="text-[10px] font-semibold text-white/50 tracking-wider uppercase flex items-center gap-1.5 mt-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block"></span>
              Mandiri Solution
            </span>
          </div>
        </Link>
      </SidebarHeader>

      {/* Nav Content */}
      <SidebarContent className="px-2 py-3 space-y-4">
        {navSections.map((section) => {
          // Filter section items based on user role
          const visibleItems = section.items.filter((item) => {
            if (role === 'admin') return true;
            if (role === 'staff') {
              return item.url !== '/technician' && item.url !== '/users';
            }
            if (role === 'teknisi') {
              return item.url === '/' || item.url === '/customers' || item.url === '/technician' || item.url === '/issues';
            }
            return false;
          });

          if (visibleItems.length === 0) return null;

          return (
            <SidebarGroup key={section.label} className="p-0">
              <SidebarGroupLabel className="text-[10px] font-black uppercase tracking-wider text-white/40 px-3 mb-1">
                {section.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const isActive = pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.title}
                          className={`h-9 px-3 rounded-xl transition-all duration-150 ${
                            isActive 
                              ? "bg-white/15 text-white font-bold shadow-sm backdrop-blur-sm" 
                              : "text-white/70 hover:text-white hover:bg-white/8 hover:translate-x-0.5"
                          }`}
                        >
                          <Link href={item.url} className="flex items-center gap-3 w-full">
                            <item.icon className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isActive ? "text-white scale-110" : "text-white/70"}`} />
                            <span className="text-xs truncate flex-1">{item.title}</span>
                            {isActive && (
                              <div className="h-1.5 w-1.5 rounded-full bg-accent shrink-0 animate-pulse" />
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}

        {/* Administration Section (Admin only) */}
        {role === 'admin' && (
          <SidebarGroup className="p-0">
            <SidebarGroupLabel className="text-[10px] font-black uppercase tracking-wider text-white/40 px-3 mb-1">
              Administrasi
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/users"}
                    tooltip="Manajemen User"
                    className={`h-9 px-3 rounded-xl transition-all duration-150 ${
                      pathname === "/users" 
                        ? "bg-white/15 text-white font-bold shadow-sm" 
                        : "text-white/70 hover:text-white hover:bg-white/8 hover:translate-x-0.5"
                    }`}
                  >
                    <Link href="/users" className="flex items-center gap-3 w-full">
                      <UsersRound className={`h-4 w-4 shrink-0 ${pathname === "/users" ? "text-white scale-110" : "text-white/70"}`} />
                      <span className="text-xs truncate">Manajemen User</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/settings"}
                    tooltip="Pengaturan Sistem"
                    className={`h-9 px-3 rounded-xl transition-all duration-150 ${
                      pathname === "/settings" 
                        ? "bg-white/15 text-white font-bold shadow-sm" 
                        : "text-white/70 hover:text-white hover:bg-white/8 hover:translate-x-0.5"
                    }`}
                  >
                    <Link href="/settings" className="flex items-center gap-3 w-full">
                      <Settings className={`h-4 w-4 shrink-0 ${pathname === "/settings" ? "text-white scale-110" : "text-white/70"}`} />
                      <span className="text-xs truncate">Pengaturan Sistem</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {/* User Card & Logout Footer */}
      <SidebarFooter className="border-t border-white/10 p-3 bg-black/10">
        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2 mb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center text-xs font-black uppercase shadow-sm">
                {username ? username.substring(0, 2) : "MT"}
              </div>
              <div className="leading-tight overflow-hidden">
                <p className="text-xs font-bold text-white truncate max-w-[110px]">{username || "User"}</p>
                <p className="text-[9px] font-semibold text-white/50 uppercase">
                  {role === 'admin' ? 'Administrator' : (role === 'staff' ? 'Staff' : 'Teknisi')}
                </p>
              </div>
            </div>
            <Badge className="bg-emerald-500/20 text-emerald-300 border-none text-[8px] px-1.5 py-0 h-4 uppercase font-bold">
              Online
            </Badge>
          </div>
        </div>

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={logout}
              tooltip="Keluar dari Aplikasi"
              className="h-9 px-3 rounded-xl text-rose-300 hover:text-white hover:bg-rose-600/30 transition-all duration-150"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-xs font-bold">Keluar Akun</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
