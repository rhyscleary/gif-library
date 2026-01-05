import './ErrorState.css';

interface ErrorStateProps {
    message?: string;
    onRetry: () => void;
}

export function ErrorState({ message = "An error has occured.", onRetry}: ErrorStateProps) {
    return (
        <div className="error-state">
            <p>{message}</p>
            <button onClick={onRetry}>Retry</button>
        </div>
    );
};