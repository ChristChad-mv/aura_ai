import { BookOpenText, Loader2, FileText, Download, Copy, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useState } from 'react';

interface NotesTabProps {
  notes: string;
  isGeneratingNotes: boolean;
  onGenerateNotes: () => void;
}

export const NotesTab = ({
  notes,
  isGeneratingNotes,
  onGenerateNotes,
}: NotesTabProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notes);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([notes], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-notes-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-6 pb-0 shrink-0">
        <div className="flex items-center gap-2">
          <BookOpenText className="w-5 h-5 text-indigo-500" />
          <h3 className="font-semibold text-lg">Study Notes</h3>
        </div>
        <div className="flex items-center gap-2">
          {notes && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="hover:bg-indigo-500/10 hover:text-indigo-600 hover:border-indigo-300"
              >
                {copied ? (
                  <>
                    <CheckCheck className="w-4 h-4 mr-1" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-1" />
                    Copy
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                className="hover:bg-indigo-500/10 hover:text-indigo-600 hover:border-indigo-300"
              >
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
            </>
          )}
          <Button
            variant="default"
            size="sm"
            onClick={onGenerateNotes}
            disabled={isGeneratingNotes}
            className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600"
          >
            {isGeneratingNotes ? (
              <>
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <BookOpenText className="w-4 h-4 mr-1" />
                Generate Notes
              </>
            )}
          </Button>
        </div>
      </div>

      {notes ? (
        <div className="flex-1 overflow-y-auto p-6 pt-4">
          <Card className="p-6 md:p-8 border-2 shadow-lg bg-card dark:bg-card h-full">
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {notes}
              </ReactMarkdown>
            </div>
          </Card>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center border-2 border-dashed border-border bg-muted/30">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h4 className="font-bold text-lg mb-2 text-foreground">
            No Notes Yet
          </h4>
          <p className="text-sm text-muted-foreground mb-6">
            Generate comprehensive study notes from this document with organized sections and key points!
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onGenerateNotes}
            disabled={isGeneratingNotes}
            className="hover:bg-indigo-500/10 hover:text-indigo-600 hover:border-indigo-300"
          >
            {isGeneratingNotes ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <BookOpenText className="w-4 h-4 mr-2" />
                Create Notes
              </>
            )}
          </Button>
        </Card>
        </div>
      )}
    </div>
  );
};
