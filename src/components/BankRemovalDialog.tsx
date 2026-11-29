/** Confirm bank removal in a themed, keyboard-accessible modal. */
import { t } from '../i18n';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  name: string;
  onClose(confirmed: boolean): void;
}

export function BankRemovalDialog({ name, onClose }: Props) {
  return (
    <ConfirmDialog
      title={t('removeBankTitle')}
      description={t('removeBankConfirm', { name })}
      cancelLabel={t('removeBankCancel')}
      confirmLabel={t('removeBankAction')}
      onClose={onClose}
    />
  );
}
