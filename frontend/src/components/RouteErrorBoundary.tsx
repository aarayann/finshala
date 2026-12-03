// Catches render errors and failed lazy-chunk loads (e.g. a stale tab after a deploy)
// so the app shows a recovery screen instead of going blank.
import { Component, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";

interface State { error: Error | null }

export default class RouteErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[Finshala] Page failed to load", error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunk = /dynamically imported module|Loading chunk|Failed to fetch/i.test(this.state.error.message);
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <h1 className="font-display text-2xl font-semibold">
          {chunk ? "A newer version of Finshala is available" : "Something went wrong on this page"}
        </h1>
        <p className="max-w-md text-muted-foreground">
          {chunk ? "Reload to get the latest version. Your saved profile is safe." : "Reload the page to try again. Your saved profile is safe."}
        </p>
        <button onClick={() => window.location.reload()} className="btn-primary">
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reload page
        </button>
      </div>
    );
  }
}
