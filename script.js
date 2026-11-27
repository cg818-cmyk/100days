const envelopeButton = document.querySelector('#open-envelope');
const envelopeStage = document.querySelector('.envelope-stage');
const envelope = document.querySelector('.envelope');
const letterWindow = document.querySelector('.letter-window');
const openingOverlay = document.querySelector('#opening-overlay');
const paper = document.querySelector('#menu-paper');
const letterPage = document.querySelector('#letter-page');
const letterBack = document.querySelector('#letter-back');
const memoryView = document.querySelector('#memory-view');
const memoryBack = document.querySelector('#memory-back');
const memorySheets = [...document.querySelectorAll('.memory-sheet')];
const memoryPrev = document.querySelector('#memory-prev');
const memoryNext = document.querySelector('#memory-next');
const imageLightbox = document.querySelector('#image-lightbox');
const imageLightboxImage = document.querySelector('#image-lightbox-image');
let lastImageTrigger = null;
let pullTimer;
let expandTimer;
let paperFocusTimer;
let closeTimer;
let paperOriginRect = null;
let paperIsClosing = false;
let memoryIndex = 0;
let pageAnimating = false;

function openPaper() {
  const start = paper.getBoundingClientRect();
  paperOriginRect = { left: start.left, top: start.top, width: start.width, height: start.height };
  const targetWidth = Math.min(window.innerWidth * 0.88, 560);
  const targetHeight = Math.min(window.innerHeight * 0.7, 680);
  const targetLeft = (window.innerWidth - targetWidth) / 2;
  const targetTop = (window.innerHeight - targetHeight) / 2;

  openingOverlay.hidden = false;
  openingOverlay.setAttribute('aria-hidden', 'false');
  openingOverlay.classList.remove('is-opening');
  paper.setAttribute('aria-hidden', 'false');
  paper.classList.remove('paper-in-envelope', 'is-pulling');
  paper.classList.add('in-overlay');
  openingOverlay.appendChild(paper);

  Object.assign(paper.style, {
    left: `${start.left}px`,
    top: `${start.top}px`,
    width: `${start.width}px`,
    height: `${start.height}px`,
    transition: 'none',
    transform: 'none',
  });
  void paper.offsetWidth;
  openingOverlay.classList.add('is-opening');
  paper.style.transition = 'left 1100ms cubic-bezier(.2,.78,.2,1), top 1100ms cubic-bezier(.2,.78,.2,1), width 1100ms cubic-bezier(.2,.78,.2,1), height 1100ms cubic-bezier(.2,.78,.2,1)';
  requestAnimationFrame(() => {
    paper.style.left = `${targetLeft}px`;
    paper.style.top = `${targetTop}px`;
    paper.style.width = `${targetWidth}px`;
    paper.style.height = `${targetHeight}px`;
  });
  expandTimer = window.setTimeout(() => paper.classList.add('is-expanded'), 1120);
  paperFocusTimer = window.setTimeout(() => {
    if (!paperIsClosing && !openingOverlay.hidden) document.querySelector('.paper-tab').focus({ preventScroll: true });
  }, 1600);
}

function closePaper() {
  window.clearTimeout(pullTimer);
  window.clearTimeout(expandTimer);
  window.clearTimeout(paperFocusTimer);
  window.clearTimeout(closeTimer);
  if (paperIsClosing) return;

  if (paper.parentElement === openingOverlay && paperOriginRect) {
    paperIsClosing = true;
    const current = paper.getBoundingClientRect();
    paper.classList.remove('is-expanded');
    openingOverlay.classList.remove('is-opening');
    Object.assign(paper.style, {
      left: `${current.left}px`,
      top: `${current.top}px`,
      width: `${current.width}px`,
      height: `${current.height}px`,
      transition: 'none',
      transform: 'none',
    });
    void paper.offsetWidth;
    paper.style.transition = 'left 680ms cubic-bezier(.4,0,.2,1), top 680ms cubic-bezier(.4,0,.2,1), width 680ms cubic-bezier(.4,0,.2,1), height 680ms cubic-bezier(.4,0,.2,1)';
    requestAnimationFrame(() => {
      paper.style.left = `${paperOriginRect.left}px`;
      paper.style.top = `${paperOriginRect.top}px`;
      paper.style.width = `${paperOriginRect.width}px`;
      paper.style.height = `${paperOriginRect.height}px`;
    });
    closeTimer = window.setTimeout(finishPaperClose, 700);
    return;
  }

  finishPaperClose();
}

function finishPaperClose() {
  if (paper.parentElement !== letterWindow) letterWindow.appendChild(paper);
  paper.classList.remove('in-overlay', 'is-expanded', 'is-pulling');
  paper.classList.add('paper-in-envelope');
  paper.removeAttribute('style');
  paper.setAttribute('aria-hidden', 'true');
  openingOverlay.hidden = true;
  openingOverlay.setAttribute('aria-hidden', 'true');
  openingOverlay.classList.remove('is-opening');
  envelopeButton.classList.remove('is-open');
  envelopeStage.classList.remove('is-open');
  envelopeButton.setAttribute('aria-expanded', 'false');
  paperOriginRect = null;
  paperIsClosing = false;
  envelopeButton.focus();
}

envelopeButton.addEventListener('click', () => {
  if (envelopeButton.classList.contains('is-open')) return;
  envelopeButton.classList.add('is-open');
  envelopeStage.classList.add('is-open');
  envelopeButton.setAttribute('aria-expanded', 'true');
  pullTimer = window.setTimeout(openPaper, 1150);
});

document.querySelectorAll('.paper-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    if (tab.dataset.tab === 'letter') {
      letterPage.classList.remove('is-visible');
      letterPage.setAttribute('aria-hidden', 'false');
      letterPage.scrollTop = 0;
      letterPage.hidden = false;
      requestAnimationFrame(() => letterPage.classList.add('is-visible'));
      return;
    }
    memoryIndex = 0;
    pageAnimating = false;
    memoryView.hidden = false;
    memoryView.setAttribute('aria-hidden', 'false');
    updateMemoryPages();
    requestAnimationFrame(() => memoryView.classList.add('is-visible'));
    document.querySelectorAll('.paper-tab').forEach((item) => {
      const selected = item === tab;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  });
});

function updateMemoryPages() {
  memorySheets.forEach((sheet, index) => {
    sheet.classList.remove('is-current', 'is-past', 'is-next', 'is-turning', 'is-arriving');
    if (index < memoryIndex) sheet.classList.add('is-past');
    else if (index === memoryIndex) sheet.classList.add('is-current');
    else if (index === memoryIndex + 1) sheet.classList.add('is-next');
  });
  memoryPrev.disabled = memoryIndex === 0 || pageAnimating;
  memoryNext.disabled = memoryIndex === memorySheets.length - 1 || pageAnimating;
}

function changeMemoryPage(direction) {
  if (pageAnimating) return;
  const nextIndex = memoryIndex + direction;
  if (nextIndex < 0 || nextIndex >= memorySheets.length) return;
  pageAnimating = true;
  const outgoing = memorySheets[memoryIndex];
  outgoing.classList.add(direction > 0 ? 'is-turning' : 'is-returning');
  memoryPrev.disabled = true;
  memoryNext.disabled = true;
  window.setTimeout(() => {
    memoryIndex = nextIndex;
    updateMemoryPages();
    memorySheets[memoryIndex].classList.add('is-arriving');
    window.requestAnimationFrame(() => memorySheets[memoryIndex].classList.remove('is-arriving'));
    pageAnimating = false;
    memoryPrev.disabled = memoryIndex === 0;
    memoryNext.disabled = memoryIndex === memorySheets.length - 1;
  }, 850);
}

memoryNext.addEventListener('click', () => changeMemoryPage(1));
memoryPrev.addEventListener('click', () => changeMemoryPage(-1));
memoryBack.addEventListener('click', () => {
  memoryView.classList.remove('is-visible');
  memoryView.setAttribute('aria-hidden', 'true');
  window.setTimeout(() => { memoryView.hidden = true; }, 300);
  document.querySelector('.paper-tab[data-tab="memories"]').focus({ preventScroll: true });
});

document.querySelectorAll('.memory-photo').forEach((photo) => {
  photo.addEventListener('click', () => {
    lastImageTrigger = photo;
    imageLightboxImage.src = photo.dataset.full;
    imageLightboxImage.alt = photo.querySelector('img').alt;
    imageLightbox.hidden = false;
    imageLightbox.setAttribute('aria-hidden', 'false');
    imageLightbox.focus({ preventScroll: true });
  });
});

function closeImageLightbox() {
  imageLightbox.hidden = true;
  imageLightbox.setAttribute('aria-hidden', 'true');
  imageLightboxImage.removeAttribute('src');
  if (lastImageTrigger) lastImageTrigger.focus({ preventScroll: true });
}

imageLightbox.addEventListener('click', (event) => {
  if (event.target === imageLightbox) closeImageLightbox();
});

letterBack.addEventListener('click', () => {
  letterPage.classList.remove('is-visible');
  letterPage.setAttribute('aria-hidden', 'true');
  window.setTimeout(() => { letterPage.hidden = true; }, 360);
});

openingOverlay.addEventListener('click', (event) => {
  if (event.target === openingOverlay) closePaper();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!imageLightbox.hidden) {
    closeImageLightbox();
    return;
  }
  if (!memoryView.hidden) {
    memoryBack.click();
    return;
  }
  if (envelopeButton.classList.contains('is-open')) closePaper();
});
