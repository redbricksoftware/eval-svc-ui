import React from 'react';

export interface NotAuthorizedProps {
  missingPermission?: string;
  className?: string;
}

/**
 * Rendered when the user lacks the required PLATFORM_ADMIN permission to view the eval admin console.
 */
export function NotAuthorized({ missingPermission, className }: NotAuthorizedProps) {
  return (
    <div role="alert" className={className} style={{ padding: '1rem' }}>
      <p>You do not have access to this page.</p>
      {missingPermission && (
        <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
          Missing permission: {missingPermission}
        </p>
      )}
    </div>
  );
}
