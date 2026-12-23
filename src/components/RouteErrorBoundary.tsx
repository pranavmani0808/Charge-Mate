import { Component, type ReactNode, type ErrorInfo } from "react";
import { Button } from "./ui/button";

interface Props {
  children: ReactNode;
  title?: string;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("RouteErrorBoundary caught:", error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-destructive/20 bg-destructive/5 p-8 text-center">
          <div className="text-xl font-semibold text-destructive">
            {this.props.title ?? "Something went wrong"}
          </div>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {this.state.error?.message ?? "An unexpected error occurred"}
          </p>
          <div className="mt-6 flex gap-3">
            <Button variant="default" onClick={this.handleRetry}>
              Try again
            </Button>
            <Button variant="outline" onClick={() => window.history.back()}>
              Go back
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
