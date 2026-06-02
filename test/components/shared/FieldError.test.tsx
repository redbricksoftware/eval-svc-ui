import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FieldError } from '../../../src/components/shared/FieldError';

describe('FieldError', () => {
  it('renders nothing when message is undefined', () => {
    const { container } = render(<FieldError message={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('renders the message text with role=alert', () => {
    render(<FieldError message="Boom" />);
    expect(screen.getByRole('alert').textContent).toBe('Boom');
  });
});
