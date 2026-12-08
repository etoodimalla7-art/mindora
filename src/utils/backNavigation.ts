type DismissHandler = () => void;

const modalDismissStack: Array<{ id: symbol; dismiss: DismissHandler }> = [];

export function registerBackDismissible(dismiss: DismissHandler): () => void {
  const id = Symbol("modal");
  modalDismissStack.push({ id, dismiss });
  return () => {
    const idx = modalDismissStack.findIndex((item) => item.id === id);
    if (idx !== -1) {
      modalDismissStack.splice(idx, 1);
    }
  };
}

export function dismissTopModal(): boolean {
  const top = modalDismissStack[modalDismissStack.length - 1];
  if (!top) return false;
  top.dismiss();
  return true;
}

export function hasOpenModals(): boolean {
  return modalDismissStack.length > 0;
}
