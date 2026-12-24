type Options = { title: string; text: string; ok?: string; danger?: boolean; copy?: string };

// Remplace confirm() et prompt() du navigateur. Échap ou clic à côté = annuler.
export function ask({ title, text, ok = 'Confirmer', danger, copy }: Options) {
  const dialog = document.createElement('dialog');
  dialog.className = 'popup';
  dialog.setAttribute('aria-labelledby', 'popup-title');
  dialog.innerHTML = '<form method="dialog"><h2 id="popup-title"></h2><p></p><div><button value="">Annuler</button><button value="ok"></button></div></form>';
  dialog.querySelector('h2')!.textContent = title;
  dialog.querySelector('p')!.textContent = text;
  const [cancel, confirm] = dialog.querySelectorAll('button');
  confirm.textContent = ok;
  confirm.className = danger ? 'danger' : 'primary';
  if (copy) {
    const input = Object.assign(document.createElement('input'), { value: copy, readOnly: true, ariaLabel: 'Lien à copier' });
    input.onfocus = () => input.select();
    dialog.querySelector('p')!.after(input);
    cancel.remove();
  }
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  document.body.append(dialog);
  dialog.showModal();
  if (danger) cancel.focus();
  return new Promise<boolean>(done => { dialog.onclose = () => { done(dialog.returnValue === 'ok'); dialog.remove(); }; });
}
