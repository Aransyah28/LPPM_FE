"use client";

import Image, { type ImageProps } from "next/image";
import { BookOpen } from "lucide-react";
import { useState } from "react";

export function BookCover({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  const [failedUrl, setFailedUrl] = useState("");
  const remote = /^https?:\/\//i.test(src);
  if (failedUrl === src || !(remote || /^\/(?!\/)/.test(src))) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-100">
        <BookOpen role="img" aria-label={alt} className="size-5 text-slate-400" />
      </div>
    );
  }
  // External catalog covers load in the browser and fall back when unavailable.
  return <Image {...props} src={src} alt={alt} unoptimized={remote} onError={() => setFailedUrl(src)} />;
}
