import { Loader2 } from "lucide-react";

/**
 * Shown only for the brief window while local data (IndexedDB) is read.
 * It used to animate a six-step fake progress bar for a guaranteed two seconds.
 */
export function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center z-50">
      <div className="flex flex-col items-center gap-6 max-w-md px-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            BYOK Chat
          </h1>
          <p className="text-muted-foreground mt-2">AI-Powered Conversations</p>
        </div>

        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <div className="absolute inset-0 h-12 w-12 animate-ping rounded-full bg-primary/20" />
        </div>

        <p className="text-xs text-muted-foreground text-center">
          Loading your local workspace
        </p>
      </div>
    </div>
  );
}
