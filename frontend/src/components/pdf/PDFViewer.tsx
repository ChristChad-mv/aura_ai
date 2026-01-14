import { useState, useEffect, useMemo } from "react";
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
}

export const PDFViewer = ({
  fileUrl,
  currentPage,
  zoom,
  onLoadSuccess,
  onLoadError,
}: PDFViewerProps) => {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="flex flex-col items-center justify-center w-full h-full">
      <Document
        file={fileUrl}
        onLoadSuccess={handleDocumentLoadSuccess}
        onLoadError={handleDocumentLoadError}
        loading={
          <div className="flex flex-col items-center justify-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading PDF...</p>
          </div>
        }
        error={
          <div className="text-center p-8 bg-destructive/10 rounded-lg">
            <p className="text-destructive font-medium">Failed to load PDF</p>
            <p className="text-sm text-muted-foreground mt-2">
              The file might be corrupted or in an unsupported format
            </p>
          </div>
        }
        options={options}
        className="flex items-center justify-center"
      >
        <Page
          pageNumber={currentPage}
          scale={zoom / 100}
          loading={
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          }
          renderTextLayer={true}
          renderAnnotationLayer={true}
          className="shadow-2xl"
        />
      </Document>
    </div>
  );
};
