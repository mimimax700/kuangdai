import { cn } from "@/lib/utils";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (this.state.hasError) {
      let en = false;
      try { en = window.localStorage.getItem("site-language") === "en"; } catch { /* ignore */ }
      return (
        <div data-error-boundary className="flex items-center justify-center min-h-screen p-8 bg-background">
          <div className="flex flex-col items-center w-full max-w-2xl p-8 text-center">
            <AlertTriangle
              size={48}
              className="text-destructive mb-6 flex-shrink-0"
            />
            <h2 className="text-xl mb-4">
              {en ? "Something went wrong loading this page." : "这个页面加载出了点问题。"}
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              {en ? "Please reload the page, or return to the home page." : "请刷新页面，或返回首页继续浏览。"}
            </p>
            <div className="flex gap-3 flex-wrap justify-center">
              <button
                onClick={() => window.location.reload()}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg",
                  "bg-primary text-primary-foreground",
                  "hover:opacity-90 cursor-pointer"
                )}
              >
                <RotateCcw size={16} />
                {en ? "Reload page" : "刷新页面"}
              </button>
              <a
                href="/"
                className="flex items-center gap-2 px-4 py-2 rounded-lg border hover:opacity-90"
              >
                {en ? "Back to home" : "返回首页"}
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
