import React, { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { ChevronLeft, ChevronRight, FileWarning, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import { resolveApiUrl } from "../utils/apiBase";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  data?: Uint8Array | null;
  url?: string | null;
  title?: string;
  heightClass?: string;
  isFr?: boolean;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  data,
  url,
  title,
  heightClass = "h-[440px]",
  isFr = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
    const taskRef: { task?: pdfjsLib.PDFDocumentLoadingTask } = {};

    const load = async () => {
      if (!data && !url) {
        setPdfDoc(null);
        setNumPages(0);
        setLoading(false);
        setError(isFr ? "Aucun fichier PDF disponible." : "No PDF document available.");
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const source = data
          ? { data: new Uint8Array(data) }
          : { url: resolveApiUrl(url || "") };
        const loadingTask = pdfjsLib.getDocument(source);
        taskRef.task = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          doc.destroy().catch(() => {});
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPageNumber(1);
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          setError(
            isFr
              ? `Impossible d'afficher le PDF (${msg || "format invalide"}).`
              : `Unable to render PDF (${msg || "invalid file"}).`
          );
          setPdfDoc(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
      if (taskRef.task) {
        taskRef.task.destroy().catch(() => {});
      }
      if (loadedDoc) {
        loadedDoc.destroy().catch(() => {});
      }
    };
  }, [data, url, isFr]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const containerWidth = containerRef.current?.clientWidth
          ? Math.max(260, containerRef.current.clientWidth - 24)
          : 520;
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = containerWidth / Math.max(1, baseViewport.width);
        const scale = Math.min(2.6, Math.max(0.5, fitScale * zoom));
        const viewport = page.getViewport({ scale });

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch {
        // Ignore cancelled render task errors
      }
    };

    renderPage();
    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, zoom]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 text-xs dark:border-[#2D3748] dark:bg-[#131824]">
        <span className="max-w-[180px] truncate font-semibold text-slate-700 dark:text-[#E2E8F0]">
          {title || "PDF"}
        </span>
        <div className="flex items-center gap-1.5">
          {numPages > 0 && (
            <>
              <button
                type="button"
                aria-label={isFr ? "Page précédente" : "Previous page"}
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-1.5 font-mono text-[11px] font-semibold tabular-nums text-slate-600 dark:text-[#94A3B8]">
                {pageNumber}/{numPages}
              </span>
              <button
                type="button"
                aria-label={isFr ? "Page suivante" : "Next page"}
                disabled={pageNumber >= numPages}
                onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={isFr ? "Dézoomer" : "Zoom out"}
            disabled={zoom <= 0.6}
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-[#94A3B8]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label={isFr ? "Zoomer" : "Zoom in"}
            disabled={zoom >= 2}
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(2))))}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className={`${heightClass} overflow-auto p-3 flex justify-center items-start`}
      >
        {loading ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-[#818CF8]" />
            <span>{isFr ? "Rendu du PDF en cours..." : "Rendering PDF..."}</span>
          </div>
        ) : error ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-rose-600 dark:text-rose-400">
            <FileWarning className="h-6 w-6" />
            <p>{error}</p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="rounded-lg bg-white shadow-sm"
            aria-label={title || "PDF document page"}
          />
        )}
      </div>
    </div>
  );
};
