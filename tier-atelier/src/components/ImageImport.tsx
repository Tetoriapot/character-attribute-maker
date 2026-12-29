import { useState } from 'react';
import { storageText as s } from '../app/storageMessages';
import { t } from '../app/messages';
import { h } from '../app/editingMessages';
import type { Tier } from '../data/types';
import { useEditor } from '../stores/editorStore';
import { addImages } from '../features/storage/session';
import { isItemNameVisible } from '../features/design/settings';
import { AssetImage } from './AssetImage';
import { Icon } from './Icon';
import { VirtualTray } from './VirtualTray';
import { Field } from './Fields';
import { Feedback } from './Properties';

function TrayImages({ tier, onClose }: { tier: Tier; onClose: () => void }) {
  const { unrankedItemIds, items, style } = useEditor((state) => state.project);
  const busy = useEditor((state) => state.busy);
  const dispatch = useEditor((state) => state.dispatch);
  const ids = unrankedItemIds.filter((id) => items[id]?.assetId);
  const [selected, setSelected] = useState(() => {
    const current = new Set(useEditor.getState().selectedIds);
    return new Set(ids.filter((id) => current.has(id)));
  });
  if (!ids.length) return null;
  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }
  function move() {
    if (dispatch({ type: 'items.move', ids: [...selected], tierId: tier.id }, s.addedToTier(tier.name, selected.size))) onClose();
  }
  function renderImage(id: string) {
    const item = items[id];
    if (!item?.assetId) return null;
    const checked = selected.has(id);
    return <button key={id} type="button" className="tray-image" aria-label={h.selectItem(item.name)} aria-pressed={checked} disabled={busy} onClick={() => toggle(id)}>
      <AssetImage assetId={item.assetId} crop={item.crop} fit="contain" />
      {isItemNameVisible(item, style) && <span className="tray-image-name">{item.name}</span>}
      {checked && <span className="tray-image-check"><Icon name="check" size={15} /></span>}
    </button>;
  }
  return <section className="tray-images" aria-label={s.fromTray}>
    <h3>{s.fromTray}</h3>
    {ids.length >= 100 ? <VirtualTray compact ids={ids} renderItem={renderImage} /> : <div className="tray-image-grid">{ids.map(renderImage)}</div>}
    <button type="button" className="button primary" disabled={busy || !selected.size} onClick={move}>{s.addSelected(selected.size)}</button>
  </section>;
}

export function ImageImport({ tierId, onDestination, onClose }: { tierId: string | null; onDestination: (id: string | null) => void; onClose: () => void }) {
  const tiers = useEditor((state) => state.project.tiers);
  const target = tiers.find((tier) => tier.id === tierId);
  const busy = useEditor((state) => state.busy);
  const errors = useEditor((state) => state.imageErrors);
  const saveError = useEditor((state) => state.saveError);
  const progress = useEditor((state) => state.progress);
  return <div className="image-import">
    <Field label={s.imageDestination}>{(id) => <select id={id} disabled={busy} value={tierId ?? ''} onChange={(event) => onDestination(event.target.value || null)}>
      <option value="">{t.unrankedItems}</option>
      {tiers.map((tier) => <option key={tier.id} value={tier.id} disabled={tier.locked}>{tier.name}{tier.locked && ` (${t.locked})`}</option>)}
    </select>}</Field>
    <Field label={s.selectFiles} hint={s.multipleFiles}>{(id) => <input id={id} type="file" multiple accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" disabled={busy || target?.locked} onChange={(event) => {
      const files = Array.from(event.target.files ?? []); event.target.value = '';
      if (files.length) void addImages(files, tierId);
    }} />}</Field>
    <div className="file-drop-hint">{s.drop}</div>
    <details className="image-limits"><summary>{s.imageHelp}</summary><p className="field-hint">{s.limits}</p></details>
    {progress && <p className="field-hint" aria-live="polite">{progress}</p>}
    {saveError && <p className="form-error" role="alert">{saveError}</p>}
    {errors.length > 0 && <ul className="import-errors" role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
    <Feedback />
    {target && !target.locked && <TrayImages tier={target} onClose={onClose} />}
  </div>;
}
