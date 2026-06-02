import { useTranslation } from 'react-i18next';
import { EVAL_SVC_I18N_NS } from '../../i18n';

export interface NotAuthorizedProps {
  missingPermission?: string;
  className?: string;
}

/**
 * Rendered when the user lacks the required PLATFORM_ADMIN permission to view the eval admin console.
 */
export function NotAuthorized({ missingPermission, className }: NotAuthorizedProps) {
  const { t } = useTranslation(EVAL_SVC_I18N_NS);
  return (
    <div role="alert" className={['p-4', className].filter(Boolean).join(' ')}>
      <p>{t('notAuthorized.heading')}</p>
      {missingPermission && (
        <p className="mt-1 text-xs text-gray-500">
          {t('notAuthorized.missingPermission', { permission: missingPermission })}
        </p>
      )}
    </div>
  );
}
