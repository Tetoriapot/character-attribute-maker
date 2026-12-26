import { useId, useState, type ClipboardEvent, type FormEvent } from 'react';
import { t } from '../app/messages';
import { nameSchema } from '../features/editor/commands';
import { confirmDrafts, useDraft } from '../features/editor/useDraft';
import { useEditor } from '../stores/editorStore';
import { Dialog } from './Dialog';
import { Icon } from './Icon';

export function RenameTiers({ onClose }: { onClose: () => void }) {
  const tiers = useEditor((state) => state.project.tiers);
  const busy = useEditor((state) => state.busy);
  const dispatch = useEditor((state) => state.dispatch);
  const [names, setNames] = useState(() => new Map(tiers.map(({ id, name }) => [id, name])));
  const [error, setError] = useState('');
  const hintId = useId();
  const changes = tiers.flatMap((tier) => {
    const name = names.get(tier.id)?.trim() ?? tier.name;
    return !tier.locked && name !== tier.name ? [{ id: tier.id, name }] : [];
  });
  useDraft(changes.length > 0);

  function paste(event: ClipboardEvent<HTMLInputElement>, start: number) {
    const text = event.clipboardData.getData('text/plain');
    if (!/[\r\n]/.test(text)) {
      const input = event.currentTarget;
      const selected = (input.selectionEnd ?? 0) - (input.selectionStart ?? 0);
      if (input.value.length - selected + text.length > input.maxLength) {
        event.preventDefault();
        setError(t.errors.name);
      }
      return;
    }
    event.preventDefault();
    const lines = text.replace(/(?:\r\n?|\n)$/, '').split(/\r\n?|\n/);
    const targets = tiers.slice(start).filter((tier) => !tier.locked);
    if (lines.length > targets.length) return setError(t.pasteTooMany(targets.length));
    const next = new Map(names);
    for (const [index, line] of lines.entries()) {
      const result = nameSchema.safeParse(line);
      if (!result.success) return setError(t.pasteInvalid(index + 1));
      next.set(targets[index]!.id, result.data);
    }
    setError('');
    setNames(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changes.length || busy) return;
    const invalid = event.currentTarget.querySelector<HTMLInputElement>('[aria-invalid="true"]');
    if (invalid) { invalid.focus(); return; }
    if (dispatch({ type: 'tiers.rename', changes }, t.renamed(changes.length))) onClose();
    else setError(useEditor.getState().error ?? t.errors.unexpected);
  }

  return <Dialog title={t.renameTiers} closeDisabled={busy} onClose={() => { if (confirmDrafts()) onClose(); }}>
    <form className="rename-tiers" onSubmit={submit} noValidate>
      <p className="muted" id={hintId}>{t.renameHint}{tiers.some((tier) => tier.locked) && t.skipLocked}</p>
      <div className="rename-row rename-head" aria-hidden="true"><span>{t.currentName}</span><span>{t.newName}</span></div>
      <div className="rename-list">
        {tiers.map((tier, index) => {
          const value = names.get(tier.id) ?? tier.name;
          const invalid = !tier.locked && !value.trim();
          const errorId = `${hintId}-${index}`;
          return <div key={tier.id} className="rename-row">
            <span className="rename-original" title={tier.name}>
              <span className="tier-swatch" style={{ backgroundColor: tier.background }} />
              <span>{tier.name}</span>
            </span>
            {tier.locked ? <span className="rename-locked"><Icon name="lock" size={15} />{t.locked}</span> :
              <input type="text" aria-label={t.tierNameAt(index + 1, tier.name)} aria-invalid={invalid}
                aria-describedby={invalid ? errorId : hintId} required maxLength={80} disabled={busy}
                value={value} onPaste={(event) => paste(event, index)}
                onChange={(event) => { setError(''); setNames(new Map(names).set(tier.id, event.target.value)); }} />}
            {invalid && <span id={errorId} className="form-error">{t.errors.name}</span>}
          </div>;
        })}
      </div>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={onClose}>{t.cancel}</button>
        <button type="submit" className="button primary" disabled={!changes.length || busy}><Icon name="check" />{t.apply}</button>
      </div>
    </form>
  </Dialog>;
}
