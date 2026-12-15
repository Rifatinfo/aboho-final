"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold">This screen hit an unexpected error</h1>
      <p className="text-sm text-muted">Your saved work is safe. Reload the screen to continue.</p>
      <Button variant="primary" className="mt-2" onClick={reset}>
        Reload screen
      </Button>
    </div>
  );
}
