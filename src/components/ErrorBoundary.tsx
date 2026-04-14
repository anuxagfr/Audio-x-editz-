import React from 'react';
import { ErrorBoundary as ReactErrorBoundary } from 'react-error-boundary';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';

interface ErrorFallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({ error, resetErrorBoundary }) => {
  let errorMessage = "Something went wrong. Please try again later.";
  let isFirestoreError = false;

  try {
    if (error?.message) {
      const parsed = JSON.parse(error.message);
      if (parsed.error && parsed.operationType) {
        isFirestoreError = true;
        errorMessage = `Firestore Error: ${parsed.error} during ${parsed.operationType} on ${parsed.path || 'unknown path'}`;
      }
    }
  } catch (e) {
    // Not a JSON error message
  }

  const handleHomeClick = () => {
    resetErrorBoundary();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-primary flex items-center justify-center p-8">
      <div className="max-w-md w-full bg-secondary border border-white/10 rounded-[2rem] p-12 text-center shadow-2xl">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-8">
          <AlertTriangle className="w-10 h-10 text-red-500" />
        </div>
        
        <h1 className="text-3xl font-black mb-4 tracking-tight">Oops!</h1>
        <p className="text-gray-400 mb-8 leading-relaxed">
          {isFirestoreError ? errorMessage : "We encountered an unexpected error. Don't worry, your data is safe."}
        </p>

        <div className="flex flex-col gap-4">
          <button
            onClick={resetErrorBoundary}
            className="w-full py-4 bg-accent text-black font-black rounded-full flex items-center justify-center gap-2 hover:scale-105 transition-transform shadow-lg shadow-accent/20"
          >
            <RefreshCcw className="w-5 h-5" />
            Try Again
          </button>
          
          <button
            onClick={handleHomeClick}
            className="w-full py-4 bg-white/5 border border-white/10 text-white font-black rounded-full flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
          >
            <Home className="w-5 h-5" />
            Back to Home
          </button>
        </div>

        {process.env.NODE_ENV === 'development' && !isFirestoreError && (
          <div className="mt-8 p-4 bg-black/40 rounded-xl text-left overflow-auto max-h-40 spotify-scrollbar">
            <p className="text-[10px] font-mono text-red-400 whitespace-pre-wrap">
              {error?.stack}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const ErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ReactErrorBoundary
      FallbackComponent={ErrorFallback}
      onReset={() => {
        // Reset the state of your app so the error doesn't happen again
        window.location.reload();
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
};

export default ErrorBoundary;
