import { Component, Suspense, type ReactNode } from 'react';
import { Button } from '../components/Button/Button';
import { retryFailedContent } from './client';
import styles from './ContentBoundary.module.css';

interface Props {
  children: ReactNode;
  /** Shown while content downloads. */
  fallback?: ReactNode;
  /** Compact variant for the sidebar. */
  compact?: boolean;
  /** Changing this clears an error (e.g. the route path, so navigating away recovers). */
  resetKey?: string;
}

interface State {
  error: Error | null;
  attempt: number;
  resetKey?: string;
}

/** Suspense plus an error boundary with a retry button, for anything that reads content with use(). */
export class ContentBoundary extends Component<Props, State> {
  state: State = { error: null, attempt: 0, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey === state.resetKey) return null;
    if (state.error) retryFailedContent(); // Navigating away from an error tries again.
    return { error: null, resetKey: props.resetKey };
  }

  render() {
    const { error, attempt } = this.state;
    const { children, fallback, compact } = this.props;
    if (error)
      return (
        <div className={compact ? styles.compact : styles.error} role="alert">
          <span>Couldn&apos;t load content. Check your connection.</span>
          <Button
            size="sm"
            onClick={() => {
              retryFailedContent();
              this.setState({ error: null, attempt: attempt + 1 });
            }}
          >
            Retry
          </Button>
        </div>
      );
    return (
      <Suspense key={attempt} fallback={fallback ?? <div className={styles.loading} aria-busy="true" />}>
        {children}
      </Suspense>
    );
  }
}
