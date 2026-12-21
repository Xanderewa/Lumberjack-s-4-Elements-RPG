import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado de renderizado.',
    };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[Zan Dur ErrorBoundary]', error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center p-6 text-stone-100"
          style={{
            background: 'radial-gradient(circle at center, #2c2017 0%, #120d0a 75%)',
          }}
        >
          <div className="max-w-md w-full rounded-xl border border-amber-700/60 bg-[#1a130e] p-6 shadow-2xl text-center space-y-4">
            <div className="text-3xl">⚔️</div>
            <h1 className="text-xl font-black tracking-wide text-amber-300">
              Zan Dur: 4 Elements RPG
            </h1>
            <p className="text-sm text-stone-300">
              Se interrumpió la escena gráfica. Tu progreso guardado está a salvo.
            </p>
            <p className="text-xs text-stone-500 break-words">{this.state.message}</p>
            <button
              onClick={this.handleReload}
              className="w-full rounded-lg border border-amber-400/70 bg-gradient-to-b from-amber-600 to-amber-800 px-4 py-2.5 text-sm font-black uppercase tracking-wider text-amber-50 hover:from-amber-500 hover:to-amber-700 cursor-pointer"
            >
              Recargar Escena
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
