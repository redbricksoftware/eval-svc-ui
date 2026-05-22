import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { NotAuthorized } from '../../src/components/shared/NotAuthorized';

describe('NotAuthorized', () => {
  it('renders access denied message', () => {
    const { getByText } = render(<NotAuthorized />);
    expect(getByText(/You do not have access to this page/)).toBeInTheDocument();
  });

  it('shows missingPermission when provided', () => {
    const { getByText } = render(<NotAuthorized missingPermission="PLATFORM_ADMIN" />);
    expect(getByText(/Missing permission: PLATFORM_ADMIN/)).toBeInTheDocument();
  });

  it('has role="alert" for accessibility', () => {
    const { getByRole } = render(<NotAuthorized />);
    expect(getByRole('alert')).toBeInTheDocument();
  });
});
