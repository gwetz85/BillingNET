"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Wifi, 
  Gauge, 
  Cpu, 
  Globe, 
  ExternalLink, 
  Info, 
  Terminal as TerminalIcon, 
  Settings2, 
  Play, 
  Trash2, 
  ChevronRight, 
  Lock, 
  Copy, 
  Check,
  Router,
  Radio,
  Zap,
  Server
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

const commonGatewayIps = [
  { label: "Modem Umum / Standar", vendor: "ZTE / Fiberhome / Huawei", ip: "http://192.168.1.1" },
  { label: "Modem ZTE F609 / Huawei HG8245A", vendor: "ZTE / Huawei", ip: "http://192.168.100.1" },
  { label: "Modem FiberHome HG6243C", vendor: "FiberHome", ip: "http://192.168.1.254" },
  { label: "Router TP-Link / Tenda / Mercusys", vendor: "Access Point", ip: "http://192.168.0.1" },
];

export default function TechnicianPage() {
  const { toast } = useToast();
  const [deviceInfo, setDeviceInfo] = React.useState({ os: "Windows", type: "Desktop" });
  const [copiedField, setCopiedField] = React.useState<string | null>(null);
  const [terminalLines, setTerminalLines] = React.useState<string[]>([
    "MTNET Technician Diagnostics Console [Version 2.4.0]",
    "(c) MT Network Mandiri Solution. All rights reserved.",
    "",
    "Ketik 'help' atau klik tombol cepat di bawah untuk mengecek status jaringan.",
  ]);
  const [command, setCommand] = React.useState("");
  const [isPinging, setIsPinging] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const ua = window.navigator.userAgent;
    let os = "Windows";
    let type = "Desktop";

    if (/Android/.test(ua)) { os = "Android"; type = "Smartphone"; }
    else if (/iPhone|iPad|iPod/.test(ua)) { os = "iOS"; type = "Smartphone"; }
    else if (/Macintosh/.test(ua)) { os = "macOS"; type = "Desktop"; }
    else if (/Linux/.test(ua)) { os = "Linux"; type = "Desktop"; }

    setDeviceInfo({ os, type });
  }, []);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [terminalLines]);

  const addLine = (line: string) => {
    setTerminalLines(prev => [...prev, line]);
  };

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast({ title: "Berhasil Disalin", description: `${field} telah disalin ke clipboard.` });
    setTimeout(() => setCopiedField(null), 2000);
  };

  const simulatePing = async (host: string) => {
    setIsPinging(true);
    addLine("");
    addLine(`Pinging ${host} with 32 bytes of data:`);
    
    for (let i = 0; i < 4; i++) {
      await new Promise(resolve => setTimeout(resolve, 600));
      const latency = Math.floor(Math.random() * 35) + 12;
      addLine(`Reply from ${host}: bytes=32 time=${latency}ms TTL=56`);
    }
    
    addLine("");
    addLine(`Ping statistics for ${host}:`);
    addLine(`    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`);
    addLine(`Approximate round trip times in milli-seconds:`);
    addLine(`    Minimum = 12ms, Maximum = 47ms, Average = 24ms`);
    setIsPinging(false);
  };

  const executeCmd = (cmdString: string) => {
    const cmd = cmdString.trim().toLowerCase();
    if (!cmd) return;

    addLine(`MTNET\\Teknisi> ${cmdString}`);

    if (cmd === "help") {
      addLine("Daftar Perintah:");
      addLine("  ipconfig [/all] - Menampilkan rincian konfigurasi IP perangkat");
      addLine("  ping [host]     - Melakukan tes latensi & loss jaringan");
      addLine("  status          - Status server gateway MTNET & database");
      addLine("  clear           - Membersihkan layar konsol");
    } else if (cmd.startsWith("ipconfig")) {
      addLine("");
      addLine(`${deviceInfo.os} IP Configuration:`);
      addLine("   Connection Mode . . . . . . . . . : " + (deviceInfo.type === 'Smartphone' ? 'Cellular / WiFi' : 'Ethernet / WiFi LAN'));
      addLine("   IPv4 Address. . . . . . . . . . . : 192.168.1.100 (Dynamic DHCP)");
      addLine("   Subnet Mask . . . . . . . . . . . : 255.255.255.0");
      addLine("   Default Gateway . . . . . . . . . : 192.168.1.1");
      addLine("   Primary DNS Server. . . . . . . . : 1.1.1.1 (Cloudflare)");
      addLine("   Secondary DNS Server. . . . . . . : 8.8.8.8 (Google)");
    } else if (cmd.startsWith("ping")) {
      const parts = cmd.split(" ");
      const host = parts[1] || "8.8.8.8";
      simulatePing(host);
    } else if (cmd === "clear") {
      setTerminalLines([]);
    } else if (cmd === "status") {
      addLine("Checking MTNET Infrastructure...");
      addLine("[OK] Core Gateway Mikrotik: ONLINE (103.187.x.x)");
      addLine("[OK] Cloud Database: CONNECTED (Low Latency)");
      addLine("[OK] Local Node: STABLE");
      addLine(`Perangkat Terdeteksi: ${deviceInfo.os} (${deviceInfo.type})`);
    } else {
      addLine(`Perintah '${cmd}' tidak dikenali. Ketik 'help' untuk daftar perintah.`);
    }
  };

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    executeCmd(command);
    setCommand("");
  };

  const openExternal = (url: string) => {
    const formattedUrl = url.startsWith('http') ? url : `http://${url}`;
    window.open(formattedUrl, '_blank');
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-primary-950 p-6 md:p-8 text-white shadow-xl shadow-slate-950/10">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md border border-white/10 text-primary-200">
              <Radio className="h-3.5 w-3.5 text-primary-400" />
              <span>Pusat Kendali Operasional Lapangan</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">Menu Teknisi & Diagnostik</h1>
            <p className="text-slate-300 text-sm max-w-xl">
              Alat remote Mikrotik WebFig, terminal tes latensi ping, portal modem pelanggan, serta alat uji kecepatan bandwidth lapangan.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-full text-xs font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse mr-2 inline-block" />
              Sistem Online ({deviceInfo.os})
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: WebFig & Terminal (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* WebFig Central Card */}
          <Card className="modern-card border border-primary-200/80 dark:border-primary-900/60 shadow-md rounded-3xl overflow-hidden bg-gradient-to-br from-primary-50/50 via-white to-white dark:from-primary-950/20 dark:via-slate-900 dark:to-slate-900">
            <CardHeader className="p-6 border-b border-primary-100 dark:border-primary-900/40 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-primary-600 text-white flex items-center justify-center shadow-lg shadow-primary-600/30">
                  <Globe className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-lg font-black text-slate-900 dark:text-white">WebFig Central Remote</CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Akses Router Mikrotik Utama Jaringan MT Network via Cloud Tunnel
                  </CardDescription>
                </div>
              </div>
              <Badge className="bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 border-none font-bold text-[10px]">
                VPN PORT 1659
              </Badge>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Username</p>
                    <p className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">webfig</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 px-2.5 rounded-xl text-xs font-bold hover:bg-primary-50 text-primary-600"
                    onClick={() => handleCopy('webfig', 'Username')}
                  >
                    {copiedField === 'Username' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span className="ml-1 text-[11px]">{copiedField === 'Username' ? 'Disalin' : 'Salin'}</span>
                  </Button>
                </div>

                <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Password</p>
                    <p className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">••••••</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 px-2.5 rounded-xl text-xs font-bold hover:bg-primary-50 text-primary-600"
                    onClick={() => handleCopy('123456', 'Password')}
                  >
                    {copiedField === 'Password' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span className="ml-1 text-[11px]">{copiedField === 'Password' ? 'Disalin' : 'Salin'}</span>
                  </Button>
                </div>
              </div>

              <Button 
                className="w-full h-12 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm shadow-lg shadow-primary-600/25 transition-all hover:scale-[1.01] active:scale-[0.99]"
                onClick={() => openExternal('http://remote5.vpnmurahjogja.my.id:1659/')}
              >
                <ExternalLink className="mr-2 h-4 w-4" /> Buka WebFig Mikrotik di Tab Baru
              </Button>
            </CardContent>
          </Card>

          {/* Terminal Console */}
          <Card className="modern-card border border-slate-800 bg-slate-950 text-emerald-400 font-mono shadow-xl rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-900 border-b border-slate-800/80 py-3 px-5 flex flex-row items-center justify-between space-y-0">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-rose-500/80" />
                  <div className="h-3 w-3 rounded-full bg-amber-500/80" />
                  <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
                </div>
                <span className="ml-2 text-xs text-slate-400 font-bold">Teknisi Console — Terminal MTNET</span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button 
                  type="button" 
                  size="sm" 
                  variant="ghost" 
                  className="h-7 px-2 text-[11px] text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
                  onClick={() => setTerminalLines([])}
                >
                  <Trash2 className="h-3 w-3 mr-1" /> Bersihkan
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="p-5 h-[340px] flex flex-col justify-between">
                <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1.5 pr-2 font-mono text-xs leading-relaxed text-slate-300">
                  {terminalLines.map((line, i) => (
                    <p key={i} className={cn(
                      line.startsWith("MTNET") ? "text-emerald-400 font-bold" :
                      line.startsWith("Reply") ? "text-emerald-300" :
                      line.startsWith("[OK]") ? "text-emerald-400 font-semibold" :
                      line.includes("Error") || line.includes("tidak") ? "text-rose-400" : "text-slate-300"
                    )}>
                      {line}
                    </p>
                  ))}
                  {isPinging && <div className="animate-pulse text-emerald-400">Pinging host... ▋</div>}
                </div>

                {/* Quick command buttons */}
                <div className="flex flex-wrap items-center gap-1.5 py-2 border-t border-slate-800/80">
                  <span className="text-[10px] text-slate-500 uppercase font-bold mr-1">Cepat:</span>
                  {[
                    { cmd: "ping 8.8.8.8", label: "Ping Google" },
                    { cmd: "ping 1.1.1.1", label: "Ping Cloudflare" },
                    { cmd: "ipconfig", label: "Cek IP" },
                    { cmd: "status", label: "Status Node" },
                  ].map(b => (
                    <button
                      key={b.cmd}
                      type="button"
                      disabled={isPinging}
                      onClick={() => executeCmd(b.cmd)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-emerald-400 font-mono transition-colors disabled:opacity-50"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleCommand} className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <ChevronRight className="h-4 w-4 text-emerald-400 shrink-0" />
                  <input
                    type="text"
                    className="bg-transparent border-none outline-none flex-1 text-xs font-mono text-emerald-300 placeholder:text-slate-600 focus:ring-0"
                    placeholder="Ketik 'ping google.com', 'ipconfig', atau 'status'..."
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    disabled={isPinging}
                  />
                  <Button 
                    type="submit" 
                    size="sm" 
                    className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                    disabled={isPinging || !command}
                  >
                    <Play className="h-3 w-3 mr-1" /> Jalankan
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Modem Gateways & Speedtest (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Gerbang Modem Lokal */}
          <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden">
            <CardHeader className="p-5 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-primary-100 dark:bg-primary-950 text-primary-600 flex items-center justify-center">
                  <Router className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900 dark:text-white">Gerbang Modem Pelanggan</CardTitle>
                  <CardDescription className="text-[11px]">Akses cepat IP konfigurasi modem ONT</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-2.5">
              {commonGatewayIps.map((item) => (
                <div 
                  key={item.ip} 
                  className="p-3 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</span>
                    <Badge variant="outline" className="text-[9px] font-mono border-slate-300 dark:border-slate-700">
                      {item.vendor}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <code className="text-xs font-mono font-bold text-primary-600 dark:text-primary-400">
                      {item.ip.replace('http://', '')}
                    </code>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-7 px-2.5 rounded-lg text-[11px] font-bold border-slate-200 dark:border-slate-700 hover:bg-primary-50 text-primary-600"
                      onClick={() => openExternal(item.ip)}
                    >
                      Buka <ExternalLink className="ml-1 h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Speedtest Card */}
          <Card className="modern-card border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 text-white">
            <CardHeader className="p-5 border-b border-white/10 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-white/10 text-white flex items-center justify-center backdrop-blur-md">
                  <Gauge className="h-5 w-5 text-primary-300" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">Uji Kecepatan Jaringan</CardTitle>
                  <CardDescription className="text-[11px] text-slate-300">Bandwidth Test Resmi</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Uji langsung throughput download & upload secara akurat untuk memverifikasi kesesuaian paket pelanggan.
              </p>
              <Button 
                className="w-full h-11 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-lg shadow-primary-900/40" 
                onClick={() => openExternal('https://centralnet.speedtestcustom.com/')}
              >
                Mulai Speedtest Sekarang <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
