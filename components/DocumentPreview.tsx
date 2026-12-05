"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Download, FileText, X } from "lucide-react";

type PdfPreviewInput = {
  title: string;
  fileName: string;
  blob: Blob;
};

type PreviewState = PdfPreviewInput & { url: string };

type DocumentPreviewContextValue = {
  previewPdf: (input: PdfPreviewInput) => void;
};

const DocumentPreviewContext = createContext<DocumentPreviewContextValue>({
  previewPdf: () => {},
});

export function useDocumentPreview() {
  return useContext(DocumentPreviewContext);
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Menyediakan pratinjau dokumen (PDF) sebelum pengguna mengunduh.
 * Modal memakai viewer PDF bawaan browser dan hanya menyimpan object URL
 * selama pratinjau terbuka.
 */
export default function DocumentPreviewProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const urlRef = useRef<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setPreview(null);
  }, []);

  const previewPdf = useCallback((input: PdfPreviewInput) => {
    if (typeof window === "undefined") return;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);

    const url = URL.createObjectURL(input.blob);
    urlRef.current = url;
    setPreview({ ...input, url });
  }, []);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  useEffect(() => {
    if (!preview) return;

    const originalOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [preview, close]);

  return (
    <DocumentPreviewContext.Provider value={{ previewPdf }}>
      {children}

      {preview && (
        <div
          className="anim-fade fixed inset-0 z-[90] flex items-stretch justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-preview-title"
            className="anim-pop flex h-[100svh] w-full flex-col overflow-hidden border-gold/25 bg-[#0E1213] sm:h-[min(90vh,900px)] sm:max-w-5xl sm:rounded-2xl sm:border sm:shadow-card"
          >
            <header className="flex items-center justify-between gap-3 border-b border-gold/15 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-[#1C2224] text-gold">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="document-preview-title"
                    className="truncate text-sm font-bold tracking-tight text-ivory"
                  >
                    {preview.title}
                  </h2>
                  <p className="truncate text-[10px] text-lavender/60">
                    {preview.fileName} &middot; {formatFileSize(preview.blob.size)}
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={close}
                className="btn-ghost shrink-0"
                aria-label="Tutup pratinjau dokumen"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="relative min-h-0 flex-1 bg-[#111714]">
              <iframe
                src={preview.url}
                title={`Pratinjau ${preview.title}`}
                className="h-full w-full border-0 bg-white"
              />
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-gold/15 px-4 py-3">
              <p className="text-[10px] leading-relaxed text-lavender/60">
                Periksa pratinjau sebelum mengunduh.
              </p>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <button type="button" onClick={close} className="btn-secondary flex-1 sm:flex-none">
                  Tutup
                </button>
                <a
                  href={preview.url}
                  download={preview.fileName}
                  className="btn-primary flex-1 sm:flex-none"
                >
                  <Download className="h-4 w-4" />
                  Unduh PDF
                </a>
              </div>
            </footer>
          </div>
        </div>
      )}
    </DocumentPreviewContext.Provider>
  );
}