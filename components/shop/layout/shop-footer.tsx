import { ArrowUpRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

const contactUrl = "https://lp2m.upnvj.ac.id/kontak/";

export function ShopFooter({ contentClassName = "mx-auto max-w-[1440px] px-5 sm:px-8" }: { contentClassName?: string }) {
  return (
    <footer className="border-t border-(--home-line) bg-(--home-hero)">
      <div className={cn(contentClassName, "grid gap-x-10 gap-y-8 py-10 sm:grid-cols-2 md:py-14 lg:grid-cols-[1.25fr_0.8fr_1.2fr]")}>
        <div>
          <Link href="/dashboard" className="inline-flex items-center gap-3 font-semibold hover:underline">
            <Image src="/images/icon_campus.webp" alt="" width={38} height={38} className="object-contain" />
            LPPM UPNVJ STORE
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-(--home-muted)">
            Etalase publikasi Lembaga Penelitian dan Pengabdian kepada Masyarakat UPN Veteran Jakarta.
          </p>
        </div>
        <nav aria-label="Navigasi footer" className="grid content-start gap-3 text-sm">
          <h2 className="text-base font-semibold">Jelajahi</h2>
          <Link href="/catalog" className="w-fit hover:underline">Katalog Buku</Link>
          <a href="https://lp2m.upnvj.ac.id/teams/lppm-upnvj-press/" className="inline-flex w-fit items-center gap-1.5 hover:underline">
            UPNVJ Press <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </nav>
        <div className="sm:col-span-2 lg:col-span-1">
          <h2 className="mb-3 text-base font-semibold">Kontak LPPM</h2>
          <address className="grid gap-3 text-sm not-italic text-(--home-muted)">
            <a href={contactUrl} className="flex w-fit items-start gap-3 hover:underline">
              <MapPin size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>Jl. RS Fatmawati, Pondok Labu<br />Jakarta Selatan, DKI Jakarta 12450</span>
            </a>
            <a href="mailto:lppm@upnvj.ac.id" className="flex w-fit items-center gap-3 hover:underline">
              <Mail size={17} aria-hidden="true" /> lppm@upnvj.ac.id
            </a>
            <a href="tel:+6285774765727" className="flex w-fit items-center gap-3 hover:underline">
              <Phone size={17} aria-hidden="true" /> +62 857-7476-5727
            </a>
            <p className="flex items-center gap-3">
              <Clock3 size={17} aria-hidden="true" /> Jam layanan 07.30–16.00 WIB
            </p>
          </address>
        </div>
      </div>
      <div className="border-t border-(--home-line)">
        <div className={cn(contentClassName, "flex flex-wrap justify-between gap-3 py-4 text-xs text-(--home-muted)")}>
          <p>© 2026 LPPM UPN Veteran Jakarta.</p>
          <a href="https://lp2m.upnvj.ac.id/" className="hover:underline">Portal resmi LPPM UPNVJ</a>
        </div>
      </div>
    </footer>
  );
}
