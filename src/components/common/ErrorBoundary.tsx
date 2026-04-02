import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div style={{
            padding: "16px",
            margin: "8px",
            background: "var(--bg-secondary)",
            border: "1px solid var(--color-danger, #e53e3e)",
            borderRadius: "var(--radius-md)",
            fontSize: "13px",
            color: "var(--text-secondary)",
          }}>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>表示エラーが発生しました</p>
            <pre style={{ fontSize: "11px", color: "var(--text-muted)", whiteSpace: "pre-wrap" }}>
              {this.state.error?.message}
            </pre>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
