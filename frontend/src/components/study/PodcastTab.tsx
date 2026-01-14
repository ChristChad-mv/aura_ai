import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface PodcastTabProps {
  // Add podcast-related props when implementing podcast functionality
  // For now, this is a placeholder
}

export const PodcastTab = (_props: PodcastTabProps) => {
  return (
    <div className="flex flex-col h-full">
      <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-lg">AI Podcast</h3>
        <Button variant="default" size="sm" disabled>
          <Mic className="w-4 h-4 mr-1" />
          Generate Podcast
        </Button>
      </div>

      <Card className="p-6 text-center">
        <MicOff className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <h4 className="font-semibold mb-2">Podcast Coming Soon</h4>
        <p className="text-sm text-muted-foreground mb-4">
          Generate an AI podcast discussion about this document.
        </p>
      </Card>
      </div>
    </div>
  );
};
