"use client";

import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BookCover } from "@/components/shared/book-cover";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import styles from "./product-detail.module.css";

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const thumbnailStrip = useRef<HTMLUListElement>(null);
  const imageIndex = images.length > 0 ? Math.min(selectedIndex, images.length - 1) : 0;
  const imageAlt = `${title} - Gambar ${imageIndex + 1}`;

  useEffect(() => {
    const strip = thumbnailStrip.current;
    const active = strip?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (!strip || !active) return;

    // Keep the selected thumbnail in view without scrolling the surrounding page.
    const thumbnail = active.getBoundingClientRect();
    const viewport = strip.getBoundingClientRect();
    if (thumbnail.left < viewport.left) strip.scrollLeft += thumbnail.left - viewport.left - 4;
    else if (thumbnail.right > viewport.right) strip.scrollLeft += thumbnail.right - viewport.right + 4;
  }, [imageIndex, images.length]);

  function moveGallery(direction: number) {
    if (images.length <= 1) return;
    setSelectedIndex((current) => (Math.min(current, images.length - 1) + direction + images.length) % images.length);
  }

  return (
    <div className="min-w-0">
      <div className={styles.coverFrame}>
        {images.length > 0 ? (
          <Dialog>
            <DialogTrigger className={styles.zoomTrigger} aria-label="Perbesar gambar buku">
              <BookCover src={images[imageIndex]} alt={imageAlt} fill sizes="(max-width: 767px) 92vw, 45vw" loading="eager" className="object-cover" />
              <span className={styles.zoomIcon}>
                <Maximize2 className="size-4" aria-hidden="true" />
              </span>
            </DialogTrigger>
            <DialogContent
              className={cn(theme.storeTheme, theme.storeDialogShell, styles.lightboxDialog)}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  moveGallery(-1);
                } else if (event.key === "ArrowRight") {
                  event.preventDefault();
                  moveGallery(1);
                }
              }}
            >
              <DialogHeader className={styles.lightboxHeader}>
                <DialogTitle className={styles.lightboxTitle}>{title}</DialogTitle>
                <p className={styles.lightboxMeta}>
                  {images.length > 1 ? `Gambar ${imageIndex + 1} dari ${images.length}` : "Pratinjau gambar produk"}
                </p>
              </DialogHeader>

              <div className={cn(styles.lightboxStage, images.length > 1 && styles.lightboxStageWithArrows)}>
                <div className={styles.lightboxMedia}>
                  <BookCover
                    src={images[imageIndex]}
                    alt={imageAlt}
                    fill
                    sizes="(max-width: 896px) 85vw, 760px"
                    className="object-contain"
                  />
                </div>
                {images.length > 1 && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(styles.galleryArrow, styles.lightboxArrowPrev)}
                      onClick={() => moveGallery(-1)}
                      aria-label="Gambar sebelumnya"
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(styles.galleryArrow, styles.lightboxArrowNext)}
                      onClick={() => moveGallery(1)}
                      aria-label="Gambar berikutnya"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className={styles.lightboxFooter}>
                  <ul className={styles.lightboxThumbs} aria-label="Pilih gambar produk">
                    {images.map((url, index) => (
                      <li key={`${url}-${index}`}>
                        <button
                          type="button"
                          className={styles.lightboxThumb}
                          aria-label={`Tampilkan gambar ${index + 1}`}
                          aria-pressed={imageIndex === index}
                          onClick={() => setSelectedIndex(index)}
                        >
                          <BookCover src={url} alt="" fill sizes="72px" className="object-cover" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </DialogContent>
          </Dialog>
        ) : (
          <BookCover src="" alt={`Sampul ${title} belum tersedia`} />
        )}
        {images.length > 1 && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(styles.galleryArrow, "left-3 top-1/2 -translate-y-1/2")}
              onClick={() => moveGallery(-1)}
              aria-label="Gambar sebelumnya"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(styles.galleryArrow, "right-3 top-1/2 -translate-y-1/2")}
              onClick={() => moveGallery(1)}
              aria-label="Gambar berikutnya"
            >
              <ChevronRight className="size-4" />
            </Button>
            <span aria-live="polite" className={styles.galleryCount}>
              {imageIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul ref={thumbnailStrip} className={styles.thumbnails} aria-label="Galeri gambar buku">
          {images.map((url, index) => (
            <li key={`${url}-${index}`} className="min-w-0">
              <button
                type="button"
                className={styles.thumbnail}
                aria-label={`Tampilkan gambar ${index + 1}`}
                aria-pressed={imageIndex === index}
                onClick={() => setSelectedIndex(index)}
              >
                <BookCover src={url} alt="" fill sizes="(max-width: 767px) 23vw, 12vw" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
