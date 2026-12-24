const copyButton = document.querySelector('[data-copy]');
const source = document.querySelector('[data-copy-source]');
const status = document.querySelector('[data-copy-status]');
const label = document.querySelector('[data-copy-label]');

if (copyButton && source && status && label && navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(source.value);
      label.textContent = 'Copied';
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
