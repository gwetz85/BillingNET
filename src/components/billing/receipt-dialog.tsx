"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useFirestore, useDoc } from "@/firebase"
import { doc } from "firebase/firestore"
import { Printer, X } from "lucide-react"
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
 * Mendapatkan tanggal Tanjungpinang yang menyesuaikan dengan bulan tagihan
 * Contoh: Periode 2026-11 -> "01 November 2026" atau tanggal bayar di bulan tersebut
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

  return (
    <div className="receipt-card bg-white text-slate-800 w-full max-w-[210mm] min-h-[140mm] mx-auto rounded-xl shadow-lg border border-slate-200 overflow-hidden flex flex-col justify-between relative print:shadow-none print:border-none print:rounded-none print:w-full print:max-w-none print:min-h-[140mm] print:m-0">
      <div className="flex-1 flex flex-col">
        {/* ================= HEADER SECTION ================= */}
        <div className="flex items-center gap-4 px-6 pt-5 pb-3">
          {/* Logo MT Network */}
          <div className="flex-shrink-0">
            <img
              src={RECEIPT_LOGO}
              alt="Logo MT Network"
              className="h-[74px] w-auto object-contain"
            />
          </div>

          {/* Company Text Info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#004899] uppercase leading-tight font-sans">
              {company?.name || "MTNETWORK MANDIRI SOLUTION"}
            </h1>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-900 tracking-tight leading-tight mt-1 uppercase">
              {company?.address || "JALAN GUDANG MINYAK , RT.002 / RW.001 , KEL. TANJUNG UNGGAT , KEC. BUKIT BESTARI"}
            </p>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-900 tracking-tight leading-tight uppercase">
              KOTA TANJUNGPINANG , PROVINSI KEPULAUAN RIAU , KODEPOS : 29112
            </p>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-900 tracking-tight leading-tight">
              Email : <span className="text-[#004899] underline font-bold">mtnetworkmandirisolution@gmail.com</span> &nbsp; WHATSAPP : {company?.phone || "0817319885"}
            </p>
          </div>
        </div>

        {/* Orange Horizontal Line */}
        <div className="h-[2.5px] bg-[#f58220] w-full" />

        {/* ================= TITLE & NO KWITANSI ================= */}
        <div className="flex items-center justify-between px-6 pt-3.5 pb-2">
          {/* Badge KWITANSI with Wifi Icon */}
          <div className="bg-[#0b3375] text-white px-6 py-1.5 rounded-2xl flex items-center gap-2.5 shadow-sm">
            <svg className="w-6 h-6 fill-white flex-shrink-0" viewBox="0 0 24 24">
              <path d="M12 18c.83 0 1.5.67 1.5 1.5S12.83 21 12 21s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5zm-4.95-3.36l1.41 1.41C9.53 14.98 10.72 14.5 12 14.5s2.47.48 3.54 1.55l1.41-1.41C15.58 13.27 13.88 12.5 12 12.5s-3.58.77-4.95 2.14zm-3.54-3.54l1.41 1.41C6.73 10.7 9.24 9.5 12 9.5s5.27 1.2 7.08 2.99l1.41-1.41C18.66 9.25 15.49 8 12 8s-6.66 1.25-8.49 3.1z"/>
            </svg>
            <span className="text-xl sm:text-2xl font-black tracking-wider uppercase font-sans">
              KWITANSI
            </span>
          </div>

          {/* No. Document */}
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-slate-900 text-sm sm:text-base">No.</span>
            <span className="border-b-2 border-slate-700 min-w-[190px] sm:min-w-[230px] font-black text-sm sm:text-base text-slate-900 px-2 pb-0.5 tracking-wider text-left inline-block">
              {docNumber}
            </span>
          </div>
        </div>

        {/* ================= MAIN BOX ================= */}
        <div className="px-6 py-2">
          <div className="border-2 border-[#1665c1] rounded-2xl overflow-hidden bg-white shadow-sm">
            {/* Row 1: Telah diterima dari */}
            <div className="flex border-b border-[#1665c1] min-h-[38px]">
              <div className="w-48 sm:w-56 bg-[#e1f0fa] px-4 py-2 font-bold text-slate-900 text-xs sm:text-sm flex items-center border-r-2 border-[#1665c1] flex-shrink-0">
                Telah diterima dari
              </div>
              <div className="flex-1 px-4 py-2 flex items-center text-xs sm:text-sm min-w-0">
                <span className="font-bold text-slate-900 mr-2 flex-shrink-0">:</span>
                <span className="font-black text-slate-900 flex-1 border-b border-slate-600 pb-0.5 tracking-wide uppercase truncate">
                  {customer?.name || "-"} {customer?.phone ? `(${customer.phone})` : ""}
                </span>
              </div>
            </div>

            {/* Row 2: Uang sejumlah */}
            <div className="flex border-b border-[#1665c1] min-h-[38px]">
              <div className="w-48 sm:w-56 bg-[#e1f0fa] px-4 py-2 font-bold text-slate-900 text-xs sm:text-sm flex items-center border-r-2 border-[#1665c1] flex-shrink-0">
                Uang sejumlah
              </div>
              <div className="flex-1 px-4 py-2 flex items-center text-xs sm:text-sm min-w-0">
                <span className="font-bold text-slate-900 mr-2 flex-shrink-0">:</span>
                <span className="font-black text-slate-900 mr-1.5 flex-shrink-0">Rp</span>
                <span className="font-black text-slate-900 text-sm sm:text-base flex-1 border-b border-slate-600 pb-0.5 tracking-wide">
                  {formattedAmount} ,-
                </span>
              </div>
            </div>

            {/* Row 3: Terbilang */}
            <div className="flex min-h-[38px]">
              <div className="w-48 sm:w-56 bg-[#e1f0fa] px-4 py-2 font-bold text-slate-900 text-xs sm:text-sm flex items-center border-r-2 border-[#1665c1] flex-shrink-0">
                Terbilang
              </div>
              <div className="flex-1 px-4 py-2 flex items-center text-xs sm:text-sm min-w-0">
                <span className="font-bold text-slate-900 mr-2 flex-shrink-0">:</span>
                <span className="font-bold italic text-slate-800 flex-1 border-b border-slate-600 pb-0.5 capitalize truncate">
                  # {terbilang(amount)} #
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= LOWER SECTION: NOTE & SIGNATURE ================= */}
        <div className="px-6 pt-2 pb-1 flex justify-between items-start gap-4 relative z-10">
          {/* Sisi Kiri: Note & Catatan */}
          <div className="space-y-3 max-w-[55%]">
            {/* Note Badge Box */}
            <div className="border-2 border-[#1665c1] rounded-2xl p-2 px-3 flex items-center gap-2.5 bg-white shadow-sm">
              <div className="w-8 h-8 rounded-full bg-[#0b3375] text-white flex items-center justify-center font-black text-base flex-shrink-0 shadow-sm">
                i
              </div>
              <div className="w-[1.5px] h-8 bg-[#1665c1] flex-shrink-0" />
              <div className="text-[10px] sm:text-[11px] leading-tight text-slate-800">
                <span className="font-black text-slate-900 block mb-0.5">Note :</span>
                <span>Lunasi pembayaran sebelum </span>
                <span className="bg-[#f57c00] text-white font-bold px-2 py-0.5 rounded-full inline-block text-[10px] mx-0.5 shadow-sm">
                  tanggal 10
                </span>
                <p className="mt-0.5 text-slate-700">untuk menghindari pemblokiran akses internet anda.</p>
              </div>
            </div>

            {/* Catatan Line */}
            <div className="flex items-baseline gap-1.5 text-[11px] sm:text-xs">
              <span className="font-bold text-slate-900 flex-shrink-0">Catatan:</span>
              <span className="border-b border-slate-600 flex-1 font-semibold text-slate-800 pb-0.5 px-1 truncate">
                {invoice?.notes || `Tagihan Internet Periode ${periodText} - Paket ${packageName}`}
              </span>
            </div>
          </div>

          {/* Sisi Kanan: Tanggal & Kasir */}
          <div className="text-right flex flex-col items-center min-w-[200px] sm:min-w-[240px]">
            <div className="text-xs sm:text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <span>Tanjungpinang ,</span>
              <span className="border-b border-slate-600 font-bold px-2 pb-0.5 text-center min-w-[130px] inline-block">
                {billingDateFormatted}
              </span>
            </div>

            <p className="font-bold text-xs sm:text-sm text-slate-900 mt-1">
              Penerima / Kasir
            </p>

            <div className="mt-9 font-bold text-xs sm:text-sm text-slate-800">
              (&nbsp;<span className="inline-block min-w-[140px] border-b border-slate-600 text-center font-bold text-slate-700">
                {company?.cashierName || "MT NETWORK"}
              </span>&nbsp;)
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM WAVE GRAPHIC ================= */}
      <div className="w-full mt-2 overflow-hidden leading-none relative">
        <img
          src={RECEIPT_BOTTOM_WAVE}
          alt="Decorasi Gelombang Kwitansi"
          className="w-full h-auto object-cover object-top block"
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
  if (!invoice) return null;

  const invoices = Array.isArray(invoice) ? invoice : [invoice];
  const db = useFirestore();
  const { data: companyProfile } = useDoc(doc(db, "settings", "company_profile"));

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Global Print Style for clean, pixel-perfect A4 printing */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          body {
            visibility: hidden !important;
            background: white !important;
          }
          div[role="dialog"] {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            max-width: none !important;
            height: auto !important;
            max-height: none !important;
            transform: none !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
            overflow: visible !important;
          }
          div[data-radix-portal] > div:first-child {
            display: none !important;
          }
          #receipt-print-root,
          #receipt-print-root * {
            visibility: visible !important;
          }
          #receipt-print-root {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          .receipt-card {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            margin-bottom: 12mm !important;
            box-shadow: none !important;
            border: 1px solid #cbd5e1 !important;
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
            <div id="receipt-print-root" className="space-y-6 max-w-[210mm] mx-auto">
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
              className="flex-1 h-12 text-base font-black bg-primary hover:bg-primary/90 text-white rounded-xl shadow-lg shadow-primary/20 transition-all"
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
