import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Loader2 } from "lucide-react";

// Configuration du worker PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

interface PDFViewerProps {
  fileUrl: string;
  currentPage: number;
  zoom: number;
  onLoadSuccess?: (numPages: number) => void;
  onLoadError?: (error: Error) => void;
  onPageChange?: (pageNumber: number) => void;
}

export const PDFViewer = ({
  fileUrl,
  currentPage,
  zoom,
  onLoadSuccess,
  onLoadError,
  onPageChange,
}: PDFViewerProps) => {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  const handleDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setLoading(false);
    onLoadSuccess?.(numPages);
  };

  const handleDocumentLoadError = (error: Error) => {
    console.error('Error loading PDF:', error);
    setLoading(false);
    onLoadError?.(error);
  };

  // Mémoriser les options pour éviter les recréations inutiles
  const options = useMemo(() => ({
    cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/standard_fonts/`,
    withCredentials: false,
    httpHeaders: {
      'Access-Control-Allow-Origin': '*',
    },
  }), []);

  // Intersection Observer pour détecter la page visible
  useEffect(() => {
    if (!numPages || !onPageChange) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const pageNumber = parseInt(entry.target.getAttribute('data-page-number') || '1');
            onPageChange(pageNumber);
          }
        });
      },
      {
        root: containerRef.current,
        rootMargin: '-50% 0px -50% 0px', // Détecter quand la page est au centre
        threshold: 0.1,
      }
    );

    // Observer toutes les pages
    Object.values(pageRefs.current).forEach((pageRef) => {
      if (pageRef) {
        observer.observe(pageRef);
      }
    });

    return () => observer.disconnect();
  }, [numPages, onPageChange]);

  return (
    <div ref={containerRef} className="w-full h-full overflow-y-auto">
      <Document
        file={fileUrl}
        onLoadSuccess={handleDocumentLoadSuccess}
        onLoadError={handleDocumentLoadError}
        loading={
          <div className="flex flex-col items-center justify-center gap-4 h-full">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading PDF...</p>
          </div>
        }
        error={
          <div className="text-center p-8 bg-destructive/10 rounded-lg mx-auto max-w-md">
            <p className="text-destructive font-medium">Failed to load PDF</p>
            <p className="text-sm text-muted-foreground mt-2">
              The file might be corrupted or in an unsupported format
            </p>
          </div>
        }
        options={options}
        className="flex flex-col items-center gap-4 py-4"
      >
        {numPages && Array.from({ length: numPages }, (_, index) => {
          const pageNumber = index + 1;
          return (
            <div 
              key={pageNumber} 
              ref={(el) => { pageRefs.current[pageNumber] = el; }}
              data-page-number={pageNumber}
              className="flex flex-col items-center gap-2"
            >
              <div className="text-xs text-muted-foreground font-medium bg-muted px-2 py-1 rounded">
                Page {pageNumber}
              </div>
              <Page
                pageNumber={pageNumber}
                scale={zoom / 100}
                loading={
                  <div className="flex items-center justify-center p-8 bg-muted/30 rounded">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                }
                renderTextLayer={true}
                renderAnnotationLayer={true}
                className="shadow-lg border border-border rounded"
              />
            </div>
          );
        })}
      </Document>
    </div>
  );
};
