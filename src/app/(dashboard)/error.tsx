"use client";

import { Button } from "@/components/ui/button";
import { ErrorCard } from "@/components/ui/error-card";

interface ErrorBoundaryProps {
  error: Error;
  reset: () => void;
}

/**
 * The error's message is never read: production replaces a server error's message with a generic
 * one, so it cannot say why the page failed. An expired session is sent to sign in by the proxy.
 */
export default function DashboardError({ reset }: ErrorBoundaryProps) {
  return (
    <ErrorCard icon="!" title="Something went wrong" description="An unexpected error occurred.">
      <Button onClick={reset}>Try again</Button>
    </ErrorCard>
  );
}
