for (const panel of document.querySelectorAll('.profile-import')) {
  const copyButton = panel.querySelector('[data-copy]');
  const source = panel.querySelector('[data-copy-source]');
  const status = panel.querySelector('[data-copy-status]');
  if (!navigator.clipboard?.writeText) continue;

  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    for (const message of document.querySelectorAll('[data-copy-status]')) message.textContent = '';
    try {
      await navigator.clipboard.writeText(source.value);
      status.textContent = 'Import code copied.';
    } catch {
      const details = source.closest('details');
      if (details) details.open = true;
      source.focus();
      source.select();
      status.textContent = 'Select and copy the import code.';
    }
  });
}

// The link also opens the GIF directly when native dialogs or JavaScript are unavailable.
const preview = document.querySelector('.addon-preview');
const dialog = document.querySelector('.preview-dialog');
if (preview && dialog?.showModal) {
  preview.setAttribute('aria-haspopup', 'dialog');
  preview.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const image = new Image();
    image.alt = 'Mira’s typing indicator and reactions in an iTell whisper conversation';
    image.src = preview.href;
    dialog.append(image);
    dialog.addEventListener('close', () => image.remove(), { once: true });
    dialog.showModal();
  });
}

const hoverMotion = matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)');

for (const target of document.querySelectorAll('[data-motion-src]')) {
  const frame = target.querySelector('.feature-media') ?? target;
  let animation;

  function hideAnimation() {
    animation?.remove();
    animation = undefined;
  }

  target.addEventListener('pointerenter', (event) => {
    if (!hoverMotion.matches || event.pointerType === 'touch' || animation) return;

    // Keep the poster visible while the animation downloads and decodes.
    const image = new Image();
    animation = image;
    image.className = 'motion-preview';
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    image.addEventListener('load', () => {
      if (animation === image && hoverMotion.matches) frame.append(image);
    }, { once: true });
    image.src = target.dataset.motionSrc;
  });

  target.addEventListener('pointerleave', hideAnimation);
  target.addEventListener('pointercancel', hideAnimation);
  hoverMotion.addEventListener('change', hideAnimation);
}
