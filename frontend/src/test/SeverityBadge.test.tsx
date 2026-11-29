import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SeverityBadge } from '../components/SeverityBadge';

describe('SeverityBadge Component', () => {
  it('renders severity number and scale correctly', () => {
    render(<SeverityBadge severity={7} />);

    expect(screen.getByText('Sev')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('/')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  it('renders with default medium (md) size classes', () => {
    const { container } = render(<SeverityBadge severity={5} />);
    const badge = container.querySelector('span.inline-flex');
    expect(badge).toHaveClass('px-2.5', 'py-0.5', 'text-xs');
  });

  it('renders with small (sm) size classes when specified', () => {
    const { container } = render(<SeverityBadge severity={3} size="sm" />);
    const badge = container.querySelector('span.inline-flex');
    expect(badge).toHaveClass('px-2', 'py-0.5', 'text-[11px]');
  });

  it('renders with large (lg) size classes when specified', () => {
    const { container } = render(<SeverityBadge severity={9} size="lg" />);
    const badge = container.querySelector('span.inline-flex');
    expect(badge).toHaveClass('px-3', 'py-1', 'text-sm', 'font-semibold');
  });

  it('handles boundary severity scores cleanly (1 and 10)', () => {
    const { rerender } = render(<SeverityBadge severity={1} />);
    expect(screen.getByText('1')).toBeInTheDocument();

    rerender(<SeverityBadge severity={10} />);
    expect(screen.getByText('10', { selector: '.font-bold' })).toBeInTheDocument();
  });
});
