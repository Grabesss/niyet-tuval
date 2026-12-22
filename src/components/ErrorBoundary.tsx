import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('NiyetTuval ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="login-backdrop">
          <div className="login-card">
            <h1>Beklenmeyen Bir Hata Oluştu</h1>
            <p className="login-subtitle">
              Uygulama güvenli şekilde durduruldu. Sayfayı yenileyerek devam edebilirsiniz.
            </p>
            <div className="inline-error">{this.state.message}</div>
            <button
              type="button"
              className="btn-login"
              onClick={() => window.location.reload()}
            >
              Yeniden Yükle
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
