import { useData } from '../store/DataContext';
import { useToast } from './Toast';
import { Modal } from './Modal';
import { StashForm } from './StashForm';

export function AddStashSheet({ onClose }: { onClose: () => void }) {
  const { data, addStash } = useData();
  const { showToast } = useToast();
  const current = data.activeStashId
    ? data.stashes.find((s) => s.id === data.activeStashId && !s.finishedAt)
    : undefined;

  return (
    <Modal title="New stash" onClose={onClose} testId="add-stash-sheet">
      <StashForm
        submitLabel="Save"
        finishPreviousName={current?.name}
        onCancel={onClose}
        onSubmit={async ({ finishPrevious, ...values }) => {
          const err = await addStash({ ...values, finishPreviousActive: finishPrevious });
          if (!err) {
            onClose();
            showToast({ message: `${values.name.trim()} is on the go.` });
          }
          return err;
        }}
      />
    </Modal>
  );
}
