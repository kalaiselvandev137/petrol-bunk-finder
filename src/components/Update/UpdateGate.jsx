import React, { useState } from 'react';
import useAppUpdate from '../../hooks/useAppUpdate';
import UpdateBanner from './UpdateBanner';
import UpdateModal from './UpdateModal';

// Mount once in the root layout, above your <Stack />.
export default function UpdateGate() {
  const { update, visible, dismiss } = useAppUpdate();
  const [open, setOpen] = useState(false);

  if (!update || !visible) return null;

  return (
    <>
      <UpdateBanner update={update} onPress={() => setOpen(true)} onClose={dismiss} />
      <UpdateModal
        visible={update.force || open}
        update={update}
        onDismiss={() => {
          setOpen(false);
          dismiss();
        }}
      />
    </>
  );
}
