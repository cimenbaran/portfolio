import { Component } from 'react';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onError: () => void;
}

export class EngineBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.warn('Museum renderer unavailable', error.message);
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
