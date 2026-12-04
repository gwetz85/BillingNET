"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useFirestore, useDoc, useUser, useMemoFirebase } from "@/firebase"
import { doc } from "firebase/firestore"
import { Printer } from "lucide-react"
import { format } from "date-fns"
import { id as localeId } from "date-fns/locale"
import { ScrollArea } from "@/components/ui/scroll-area"
import { terbilang, formatBillingPeriod, safeDate } from "@/lib/format"
import { RECEIPT_LOGO, RECEIPT_BOTTOM_WAVE } from "./receipt-assets"

interface ReceiptDialogProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  invoice: any | any[]
  customer: any | ((id: string) => any)
  packageName: string | ((id: string) => string)
}

interface ReceiptProps {
  invoice: any
  customer: any
  packageName: string
  company: any
}

/**
 * Menyesuaikan tanggal sesuai dengan bulan tagihan (Periode)
 * Contoh: 2026-11 -> "01 November 2026" (atau tanggal bayar di bulan tersebut)
 */
function getBillingMonthDate(billingPeriod?: string, paymentDate?: any, createdAt?: any): string {
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  if (billingPeriod && typeof billingPeriod === "string" && billingPeriod.includes("-")) {
    const parts = billingPeriod.split("-");
    const year = parts[0];
    const monthNum = parseInt(parts[1], 10);
    const monthIndex = monthNum - 1;
    const monthName = monthIndex >= 0 && monthIndex < 12 ? months[monthIndex] : parts[1];

    let day = "01";
    if (paymentDate) {
      const pd = safeDate(paymentDate);
      if (pd.getMonth() === monthIndex && String(pd.getFullYear()) === year) {
        day = String(pd.getDate()).padStart(2, "0");
      }
    } else if (createdAt) {
      const cd = safeDate(createdAt);
      if (cd.getMonth() === monthIndex && String(cd.getFullYear()) === year) {
        day = String(cd.getDate()).padStart(2, "0");
      }
    }
    return `${day} ${monthName} ${year}`;
  }

  return format(new Date(), "dd MMMM yyyy", { locale: localeId });
}

export const Receipt = ({ invoice, customer, packageName, company }: ReceiptProps) => {
  const docNumber = 
    invoice?.invoiceNumber || 
    invoice?.noKwitansi || 
    `INV-${String(invoice?.billingPeriod || "").replace("-", "")}-${String(invoice?.id || "").substring(0, 6).toUpperCase()}`;

  const amount = Number(invoice?.amount || 0);
  const formattedAmount = amount.toLocaleString("id-ID");
  const billingDateFormatted = getBillingMonthDate(invoice?.billingPeriod, invoice?.paymentDate, invoice?.createdAt);
  const periodText = formatBillingPeriod(invoice?.billingPeriod);

  // Resolusi data pelanggan (Nama & Nomor Ponsel Terdaftar)
  const customerObj = 
    customer || 
    (invoice?.customer && typeof invoice.customer === "object" ? invoice.customer : null);

  const customerName = String(
    customerObj?.name || 
    customerObj?.nama || 
    customerObj?.fullName || 
    customerObj?.customerName || 
    invoice?.customerName || 
    invoice?.nama || 
    "-"
  ).trim();

  const rawPhone = 
    customerObj?.phone || 
    customerObj?.whatsapp || 
    customerObj?.telp || 
    customerObj?.telephone || 
    customerObj?.noHp || 
    customerObj?.hp || 
    invoice?.customerPhone || 
    invoice?.phone || 
    invoice?.whatsapp || 
    "";

  const customerPhone = String(rawPhone || "").trim();
  const formattedPhone = customerPhone 
    ? (customerPhone.startsWith("(") ? customerPhone : `(${customerPhone})`) 
    : "";

  return (
    <div 
      className="receipt-card"
      style={{
        backgroundColor: "#ffffff",
        color: "#1e293b",
        width: "100%",
        maxWidth: "195mm",
        margin: "0 auto 12mm auto",
        borderRadius: "14px",
        border: "1.5px solid #cbd5e1",
        overflow: "hidden",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxSizing: "border-box",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
      }}
    >
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {/* ================= HEADER SECTION ================= */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "16px 20px 10px 20px" }}>
          {/* Logo MT Network */}
          <div style={{ flexShrink: 0 }}>
            <img
              src={RECEIPT_LOGO}
              alt="Logo MT Network"
              style={{ height: "66px", width: "auto", objectFit: "contain", display: "block" }}
            />
          </div>

          {/* Company Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: "19px", fontWeight: 900, letterSpacing: "-0.02em", color: "#004899", textTransform: "uppercase", margin: 0, lineHeight: 1.2 }}>
              {company?.name || "MTNETWORK MANDIRI SOLUTION"}
            </h1>
            <p style={{ fontSize: "10.5px", fontWeight: 700, color: "#0f172a", margin: "3px 0 0 0", lineHeight: 1.25, textTransform: "uppercase" }}>
              {company?.address || "JALAN GUDANG MINYAK , RT.002 / RW.001 , KEL. TANJUNG UNGGAT , KEC. BUKIT BESTARI"}
            </p>
            <p style={{ fontSize: "10.5px", fontWeight: 700, color: "#0f172a", margin: "1px 0 0 0", lineHeight: 1.25, textTransform: "uppercase" }}>
              KOTA TANJUNGPINANG , PROVINSI KEPULAUAN RIAU , KODEPOS : 29112
            </p>
            <p style={{ fontSize: "10.5px", fontWeight: 700, color: "#0f172a", margin: "1px 0 0 0", lineHeight: 1.25 }}>
              Email : <span style={{ color: "#004899", textDecoration: "underline", fontWeight: 700 }}>mtnetworkmandirisolution@gmail.com</span> &nbsp; WHATSAPP : {company?.phone || "0817319885"}
            </p>
          </div>
        </div>

        {/* Orange Horizontal Divider */}
        <div style={{ height: "2.5px", backgroundColor: "#f58220", width: "100%" }} />

        {/* ================= TITLE & NO KWITANSI ================= */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px 8px 20px" }}>
          {/* Badge KWITANSI with Wifi Icon */}
          <div style={{ backgroundColor: "#0b3375", color: "#ffffff", padding: "5px 20px", borderRadius: "14px", display: "inline-flex", alignItems: "center", gap: "8px", boxShadow: "0 1px 2px rgba(0,0,0,0.1)" }}>
            <svg style={{ width: "20px", height: "20px", fill: "#ffffff", flexShrink: 0 }} viewBox="0 0 24 24">
              <path d="M12 18c.83 0 1.5.67 1.5 1.5S12.83 21 12 21s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5zm-4.95-3.36l1.41 1.41C9.53 14.98 10.72 14.5 12 14.5s2.47.48 3.54 1.55l1.41-1.41C15.58 13.27 13.88 12.5 12 12.5s-3.58.77-4.95 2.14zm-3.54-3.54l1.41 1.41C6.73 10.7 9.24 9.5 12 9.5s5.27 1.2 7.08 2.99l1.41-1.41C18.66 9.25 15.49 8 12 8s-6.66 1.25-8.49 3.1z"/>
            </svg>
            <span style={{ fontSize: "19px", fontWeight: 900, letterSpacing: "1.5px", textTransform: "uppercase" }}>
              KWITANSI
            </span>
          </div>

          {/* No. Dokumen */}
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
            <span style={{ fontWeight: 700, color: "#0f172a", fontSize: "14px" }}>No.</span>
            <span style={{ borderBottom: "2px solid #334155", minWidth: "180px", fontWeight: 900, fontSize: "14px", color: "#0f172a", padding: "0 6px 2px 6px", letterSpacing: "0.5px", display: "inline-block" }}>
              {docNumber}
            </span>
          </div>
        </div>

        {/* ================= MAIN DATA BOX ================= */}
        <div style={{ padding: "4px 20px 8px 20px" }}>
          <div style={{ border: "2px solid #1665c1", borderRadius: "14px", overflow: "hidden", backgroundColor: "#ffffff" }}>
            {/* Row 1: Telah diterima dari */}
            <div style={{ display: "flex", borderBottom: "1.5px solid #1665c1", minHeight: "36px" }}>
              <div style={{ width: "200px", backgroundColor: "#e1f0fa", padding: "7px 14px", fontWeight: 700, color: "#0f172a", fontSize: "12px", borderRight: "2px solid #1665c1", display: "flex", alignItems: "center", flexShrink: 0 }}>
                Telah diterima dari
              </div>
              <div style={{ flex: 1, padding: "7px 14px", display: "flex", alignItems: "center", fontSize: "12px", minWidth: 0 }}>
                <span style={{ fontWeight: 700, color: "#0f172a", marginRight: "8px", flexShrink: 0 }}>:</span>
                <span style={{ fontWeight: 900, color: "#0f172a", flex: 1, borderBottom: "1px solid #94a3b8", paddingBottom: "2px", letterSpacing: "0.5px", textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {customerName} {formattedPhone}
                </span>
              </div>
            </div>

            {/* Row 2: Uang sejumlah */}
            <div style={{ display: "flex", borderBottom: "1.5px solid #1665c1", minHeight: "36px" }}>
              <div style={{ width: "200px", backgroundColor: "#e1f0fa", padding: "7px 14px", fontWeight: 700, color: "#0f172a", fontSize: "12px", borderRight: "2px solid #1665c1", display: "flex", alignItems: "center", flexShrink: 0 }}>
                Uang sejumlah
              </div>
              <div style={{ flex: 1, padding: "7px 14px", display: "flex", alignItems: "center", fontSize: "12px", minWidth: 0 }}>
                <span style={{ fontWeight: 700, color: "#0f172a", marginRight: "8px", flexShrink: 0 }}>:</span>
                <span style={{ fontWeight: 900, color: "#0f172a", marginRight: "6px", flexShrink: 0 }}>Rp</span>
                <span style={{ fontWeight: 900, color: "#0f172a", fontSize: "13.5px", flex: 1, borderBottom: "1px solid #94a3b8", paddingBottom: "2px", letterSpacing: "0.5px" }}>
                  {formattedAmount} ,-
                </span>
              </div>
            </div>

            {/* Row 3: Terbilang */}
            <div style={{ display: "flex", minHeight: "36px" }}>
              <div style={{ width: "200px", backgroundColor: "#e1f0fa", padding: "7px 14px", fontWeight: 700, color: "#0f172a", fontSize: "12px", borderRight: "2px solid #1665c1", display: "flex", alignItems: "center", flexShrink: 0 }}>
                Terbilang
              </div>
              <div style={{ flex: 1, padding: "7px 14px", display: "flex", alignItems: "center", fontSize: "12px", minWidth: 0 }}>
                <span style={{ fontWeight: 700, color: "#0f172a", marginRight: "8px", flexShrink: 0 }}>:</span>
                <span style={{ fontWeight: 700, fontStyle: "italic", color: "#1e293b", flex: 1, borderBottom: "1px solid #94a3b8", paddingBottom: "2px", textTransform: "capitalize", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  # {terbilang(amount)} #
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= LOWER SECTION: NOTE & SIGNATURE ================= */}
        <div style={{ padding: "4px 20px 2px 20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
          {/* Kiri: Note */}
          <div style={{ maxWidth: "56%", display: "flex", flexDirection: "column" }}>
            {/* Note Badge Box */}
            <div style={{ border: "2px solid #1665c1", borderRadius: "12px", padding: "7px 10px", display: "flex", alignItems: "center", gap: "10px", backgroundColor: "#ffffff" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", backgroundColor: "#0b3375", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: "14px", flexShrink: 0 }}>
                i
              </div>
              <div style={{ width: "1.5px", height: "30px", backgroundColor: "#1665c1", flexShrink: 0 }} />
              <div style={{ fontSize: "10px", lineHeight: 1.25, color: "#1e293b" }}>
                <span style={{ fontWeight: 900, color: "#0f172a", display: "block", marginBottom: "1px" }}>Note :</span>
                <span>Lunasi pembayaran sebelum </span>
                <span style={{ backgroundColor: "#f57c00", color: "#ffffff", fontWeight: 700, padding: "1px 6px", borderRadius: "10px", display: "inline-block", fontSize: "9.5px", margin: "0 2px" }}>
                  tanggal 10
                </span>
                <p style={{ margin: "2px 0 0 0", color: "#334155" }}>untuk menghindari pemblokiran akses internet anda.</p>
              </div>
            </div>
          </div>

          {/* Kanan: Tanggal & Kasir */}
          <div style={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "center", minWidth: "190px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "#0f172a", display: "flex", alignItems: "center", gap: "6px" }}>
              <span>Tanjungpinang ,</span>
              <span style={{ borderBottom: "1px solid #475569", fontWeight: 700, padding: "0 6px 2px 6px", textAlign: "center", minWidth: "115px", display: "inline-block" }}>
                {billingDateFormatted}
              </span>
            </div>

            <p style={{ fontWeight: 700, fontSize: "12px", color: "#0f172a", margin: "4px 0 0 0" }}>
              Penerima / Kasir
            </p>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM WAVE GRAPHIC ================= */}
      <div style={{ width: "100%", marginTop: "4px", lineHeight: 0, overflow: "hidden" }}>
        <img
          src={RECEIPT_BOTTOM_WAVE}
          alt="Decorasi Gelombang Kwitansi"
          style={{ width: "100%", height: "auto", display: "block", objectFit: "cover", objectPosition: "top" }}
        />
      </div>
    </div>
  );
};

export function ReceiptDialog({
  isOpen,
  onOpenChange,
  invoice,
  customer,
  packageName,
}: ReceiptDialogProps) {
  const db = useFirestore();
  const { user } = useUser();
  const companyProfileRef = useMemoFirebase(
    () => (user ? doc(db, "settings", "company_profile") : null),
    [db, user]
  );
  const { data: companyProfile } = useDoc(companyProfileRef);

  if (!invoice) return null;

  const invoices = (Array.isArray(invoice) ? invoice : [invoice]).filter(Boolean);
  if (invoices.length === 0) return null;

  // Specialized printing mechanism via dedicated hidden iframe
  // This guarantees 100% full-page unclipped printing regardless of Dialog overflow
  const handlePrint = () => {
    const printArea = document.getElementById("receipt-print-root");
    if (!printArea) {
      window.print();
      return;
    }

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Cetak Kwitansi MT Network</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 8mm;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              color: #1e293b !important;
              font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .print-wrapper {
              width: 100% !important;
              max-width: 195mm !important;
              margin: 0 auto !important;
              padding: 0 !important;
            }
            .receipt-card {
              box-shadow: none !important;
              border: 1.5px solid #1665c1 !important;
              margin-bottom: 10mm !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              box-sizing: border-box !important;
            }
          </style>
        </head>
        <body>
          <div class="print-wrapper">
            ${printArea.innerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 350);
  };

  return (
    <>
      {/* Global Fallback for Ctrl + P */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          html, body, #__next, div[data-radix-portal], div[role="dialog"] {
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
            background: white !important;
          }
          div[data-radix-portal] > div:first-child {
            display: none !important;
          }
          .no-print {
            display: none !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden border-none shadow-2xl flex flex-col max-h-[96vh] bg-slate-900 rounded-2xl">
          {/* Modal Header */}
          <DialogHeader className="p-5 bg-slate-900 text-white flex-shrink-0 flex flex-row items-center justify-between border-b border-slate-800 no-print">
            <DialogTitle className="flex items-center gap-2.5 text-lg font-bold">
              <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                <Printer className="h-4 w-4" />
              </div>
              {invoices.length > 1 ? `Cetak Kwitansi Massal (${invoices.length} Lembar)` : "Pratinjau Kwitansi Pembayaran"}
            </DialogTitle>
          </DialogHeader>

          {/* Scroll Area Preview */}
          <ScrollArea className="flex-1 bg-slate-200/70 p-4 md:p-8">
            <div id="receipt-print-root" className="space-y-6 max-w-[195mm] mx-auto">
              {invoices.map((inv, idx) => {
                const cust = typeof customer === "function" ? customer(inv.customerId) : customer;
                const pkgName = typeof packageName === "function" ? packageName(inv.customerId) : packageName;

                return (
                  <Receipt
                    key={inv.id || idx}
                    invoice={inv}
                    customer={cust}
                    packageName={pkgName}
                    company={companyProfile}
                  />
                );
              })}
            </div>
          </ScrollArea>

          {/* Action Buttons */}
          <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-800 flex gap-3 flex-shrink-0 no-print">
            <Button
              onClick={handlePrint}
              className="flex-1 h-12 text-base font-black bg-primary hover:bg-primary/90 text-white rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
            >
              <Printer className="mr-2 h-5 w-5" /> CETAK SEKARANG
            </Button>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="px-6 h-12 font-bold text-slate-400 border-slate-700 hover:bg-slate-800 hover:text-white rounded-xl"
            >
              Tutup
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
