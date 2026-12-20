const SANITY_PROJECT_ID = 'vfppkkyz';
const SANITY_DATASET = 'production';
const SANITY_API_VERSION = '2024-01-01';

// Which photos each page's gallery pulls in. "home" shows a curated pick
// (the `featured` flag in Sanity); the category pages show everything
// tagged for that category. Set via <body data-gallery="..."> on each page.
const GALLERY_QUERIES = {
  home: '*[_type == "photo" && featured == true]',
  people: '*[_type == "photo" && category in ["people", "portraits", "lifestyle"]]',
  places: '*[_type == "photo" && category == "places"]',
  things: '*[_type == "photo" && category == "things"]',
};

// Both overlays this guards (mobile nav drawer, lightbox) are fully
// opaque and cover the whole screen, so there's never any exposed
// background left for a touch to scroll. A plain overflow lock is
// enough, and unlike pinning <body> to its scroll offset (which fights
// with mobile browsers' dynamic address bar and makes the page jump
// once the overlay closes) it never touches scroll position at all.
let scrollLockCount = 0;
// While scroll is locked (overflow: hidden), the browser's own scroll
// restoration — e.g. from history.back() while the lightbox closes — can
// silently reset scrollY to 0 before we unlock. Saving and re-applying it
// ourselves on unlock means the page always lands back where it was,
// instead of wherever that race happened to leave it.
let savedScrollY = 0;

function lockScroll() {
  if (scrollLockCount === 0) {
    savedScrollY = window.scrollY;
  }
  scrollLockCount += 1;
  document.documentElement.classList.add('scroll-locked');
}

function unlockScroll() {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.documentElement.classList.remove('scroll-locked');
    window.scrollTo({ top: savedScrollY, left: 0, behavior: 'auto' });
  }
}

function heartSvg() {
  return '<svg viewBox="0 0 24 24"><path d="M12 21s-7.2-4.6-9.8-9C.6 8.6 1.9 4.9 5.3 3.9c2-.6 4 .1 5.3 1.7l1.4 1.7 1.4-1.7c1.3-1.6 3.3-2.3 5.3-1.7 3.4 1 4.7 4.7 3.1 8.1-2.6 4.4-9.8 9-9.8 9z"/></svg>';
}

async function fetchPhotos() {
  const page = document.body.dataset.gallery || 'home';
  const baseQuery = GALLERY_QUERIES[page] || GALLERY_QUERIES.home;
  const query = encodeURIComponent(
    `${baseQuery} | order(order asc, _createdAt desc){_id, category, "album": album->title, alt, "imageUrl": image.asset->url}`
  );
  const url = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${query}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sanity request failed: ${res.status}`);
    const data = await res.json();
    return Array.isArray(data.result) ? data.result : [];
  } catch (err) {
    console.error('Could not load photos from Sanity, keeping placeholders:', err);
    return [];
  }
}

// Sanity asset URLs end in "-<width>x<height>.<ext>" (e.g. ...-2000x3000.jpg).
// Reading that back out lets us set width/height attributes on the <img>
// before it ever loads, so the browser reserves the right amount of space
// up front instead of the masonry grid reflowing under you as each image
// comes in.
function getImageDimensions(url) {
  const match = url.match(/-(\d+)x(\d+)\.\w+$/);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}

function renderPhotos(photos) {
  const gallery = document.querySelector('.masonry');
  if (!gallery || !photos.length) return;

  gallery.innerHTML = '';

  photos.forEach((photo) => {
    if (!photo.imageUrl) return;

    const figure = document.createElement('figure');
    figure.className = 'masonry-item';
    if (photo.category) figure.dataset.category = photo.category;
    if (photo.album) figure.dataset.album = photo.album;
    if (photo._id) figure.dataset.photoId = photo._id;

    const img = document.createElement('img');
    img.src = `${photo.imageUrl}?w=800&auto=format`;
    img.alt = photo.alt || '';
    img.loading = 'lazy';

    const dimensions = getImageDimensions(photo.imageUrl);
    if (dimensions) {
      img.width = dimensions.width;
      img.height = dimensions.height;
    }

    const btn = document.createElement('button');
    btn.className = 'like-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Save image');
    btn.innerHTML = heartSvg();

    figure.append(img, btn);
    gallery.appendChild(figure);
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const photos = await fetchPhotos();
  renderPhotos(photos);

  // On the People page, arriving via /people/portraits or /people/lifestyle
  // (or the older #portraits / #lifestyle hash) pre-applies that sub-filter.
  const path = window.location.pathname.replace(/\/$/, '');
  const pathSub = path.endsWith('/portraits') ? 'portraits' : path.endsWith('/lifestyle') ? 'lifestyle' : null;
  const hash = window.location.hash.replace('#', '');
  const sub = pathSub || (hash === 'portraits' || hash === 'lifestyle' ? hash : null);
  if (sub) {
    applyFilter(sub);
  }

  // Arriving via a shared single-photo link (?photo=<id>) opens straight
  // into that photo instead of the plain grid.
  const sharedId = new URLSearchParams(window.location.search).get('photo');
  if (sharedId) {
    const item = findItemByPhotoId(sharedId);
    if (item) {
      const items = getVisibleItems(item);
      const index = items.indexOf(item);
      if (index !== -1) openLightbox(items, index, { push: false });
    }
  }
});

// Keeps the lightbox in sync with the browser's own back/forward
// buttons: landing on an entry with ?photo=<id> shows that photo,
// landing on one without it closes the lightbox.
window.addEventListener('popstate', () => {
  const id = new URLSearchParams(window.location.search).get('photo');
  if (id) {
    const item = findItemByPhotoId(id);
    if (item) {
      const items = getVisibleItems(item);
      const index = items.indexOf(item);
      if (index !== -1) openLightbox(items, index, { push: false });
    }
  } else if (lightbox && lightbox.classList.contains('open')) {
    closeLightbox(true);
  }
});

// Delegated so it works for both the static placeholder figures and
// the ones rendered dynamically from Sanity above.
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.like-btn');
  if (btn) btn.classList.toggle('liked');
});

function applyFilter(filterValue) {
  document.querySelectorAll('.masonry-item').forEach((item) => {
    const category = item.dataset.category;
    let show;

    if (!filterValue) {
      show = true;
    } else if (filterValue === 'people-group') {
      show = category === 'people' || category === 'portraits' || category === 'lifestyle';
    } else {
      show = category === filterValue;
    }

    item.classList.toggle('filtered-out', !show);
  });
}

document.querySelectorAll('[data-filter]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    applyFilter(link.dataset.filter);
    document.querySelector('#work')?.scrollIntoView({ behavior: 'smooth' });
  });
});

// ---------- Mobile menu ----------

const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
const navOverlay = document.querySelector('.nav-overlay');
const navClose = document.querySelector('.nav-close');
const navBack = document.querySelector('.nav-back');
const peopleLink = document.querySelector('.nav-link--expandable');

function openMobileNav() {
  mainNav.classList.add('nav-open');
  navOverlay?.classList.add('nav-open');
  menuToggle.setAttribute('aria-expanded', 'true');
  lockScroll();
}

function closeMobileNav() {
  if (mainNav.contains(document.activeElement)) {
    document.activeElement.blur();
  }
  mainNav.classList.remove('nav-open');
  mainNav.classList.remove('show-people');
  navOverlay?.classList.remove('nav-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  unlockScroll();
}

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', openMobileNav);
  navClose?.addEventListener('click', closeMobileNav);
  navOverlay?.addEventListener('click', closeMobileNav);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('nav-open')) {
      closeMobileNav();
    }
  });

  // In the mobile overlay, tapping "People" reveals the Portraits/Lifestyle
  // sub-list in place instead of navigating away; "« Back" returns to the
  // main list. On desktop (no nav-open) it behaves as a normal link.
  peopleLink?.addEventListener('click', (e) => {
    if (mainNav.classList.contains('nav-open')) {
      e.preventDefault();
      mainNav.classList.add('show-people');
    }
  });

  navBack?.addEventListener('click', () => {
    mainNav.classList.remove('show-people');
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    if (link === peopleLink) return;
    link.addEventListener('click', closeMobileNav);
  });
}

const subscribeForm = document.querySelector('.subscribe-form');
if (subscribeForm) {
  subscribeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    subscribeForm.reset();
  });
}

// ---------- Lightbox ----------

const lightbox = document.getElementById('lightbox');
const lightboxImage = document.querySelector('.lightbox-image');
const lightboxLike = document.querySelector('.lightbox-like');
const lightboxAlbumName = document.querySelector('.lightbox-album-name');
const lightboxAlbumCounter = document.querySelector('.lightbox-album-counter');
const lightboxCounter = document.querySelector('.lightbox-counter');
let lightboxItems = [];
let lightboxIndex = 0;
// True only when the lightbox's current history entry was pushed by us
// (a click, not a direct/shared link load) — tells closeLightbox whether
// it's safe to go "back" to the gallery or whether it should just strip
// the ?photo= param from the current entry instead.
let lightboxPushedState = false;

function buildPhotoUrl(id) {
  const url = new URL(window.location.href);
  url.searchParams.set('photo', id);
  return url.pathname + url.search + url.hash;
}

function buildCleanUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete('photo');
  return url.pathname + url.search + url.hash;
}

function findItemByPhotoId(id) {
  return Array.from(document.querySelectorAll('.masonry-item')).find((el) => el.dataset.photoId === id) || null;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Groups the clicked photo belongs to, most specific first: its own
// album (the same place/thing/person, multiple shots) if it has one,
// else its category (e.g. portraits vs lifestyle), else every visible
// photo on the page. This is what keeps prev/next inside the right set.
function getVisibleItems(item) {
  const items = Array.from(document.querySelectorAll('.masonry-item:not(.filtered-out)'));
  if (!item) return items;

  const album = item.dataset.album;
  if (album) return items.filter((i) => i.dataset.album === album);

  const category = item.dataset.category;
  if (category) return items.filter((i) => i.dataset.category === category);

  return items;
}

function showLightboxImage() {
  const item = lightboxItems[lightboxIndex];
  if (!item) return;

  const img = item.querySelector('img');
  lightboxImage.src = img.src;
  lightboxImage.alt = img.alt;

  const liked = item.querySelector('.like-btn')?.classList.contains('liked');
  lightboxLike.classList.toggle('liked', !!liked);

  const label = item.dataset.album || (item.dataset.category && capitalize(item.dataset.category));
  const counterText = `${lightboxIndex + 1}/${lightboxItems.length}`;

  if (lightboxAlbumName) {
    lightboxAlbumName.textContent = label || '';
  }

  // Desktop shows the counter inline next to the name; mobile shows it
  // at the bottom instead (toggled via CSS, both are always kept in sync).
  if (lightboxAlbumCounter) {
    lightboxAlbumCounter.textContent = label ? ` ${counterText}` : counterText;
  }

  if (lightboxCounter) {
    lightboxCounter.textContent = counterText;
  }

  // Keep the address bar pointing at whichever photo is currently shown
  // (including after prev/next) so copying it always shares this photo.
  const id = item.dataset.photoId;
  if (id) {
    history.replaceState({ photoId: id }, '', buildPhotoUrl(id));
  }
}

const LIGHTBOX_FLY_MS = 380;

// The thumbnail belonging to whichever photo is currently shown, so the
// fly animation always matches the photo's own grid slot — wherever
// prev/next has navigated to — not just the one first clicked.
function getActiveThumbImg() {
  return lightboxItems[lightboxIndex]?.querySelector('img') || null;
}

// Classic FLIP: instantly place the (already laid-out) lightbox image at
// the thumbnail's position/size via transform, then transition that
// transform back to none so it visibly flies from the thumbnail to its
// centered spot.
function flyImageIn() {
  const thumb = getActiveThumbImg();
  const endRect = lightboxImage.getBoundingClientRect();
  if (!thumb || !endRect.width || !endRect.height) return;

  const startRect = thumb.getBoundingClientRect();
  const scaleX = startRect.width / endRect.width;
  const scaleY = startRect.height / endRect.height;
  const dx = (startRect.left + startRect.width / 2) - (endRect.left + endRect.width / 2);
  const dy = (startRect.top + startRect.height / 2) - (endRect.top + endRect.height / 2);

  lightboxImage.style.transition = 'none';
  lightboxImage.style.transform = `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`;

  // Force the browser to paint the starting transform before animating,
  // otherwise it just sees the final state and skips straight to it.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      lightboxImage.style.transition = `transform ${LIGHTBOX_FLY_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      lightboxImage.style.transform = 'translate(0, 0) scale(1)';
    });
  });
}

function openLightbox(items, startIndex, { push = true } = {}) {
  lightboxItems = items;
  if (!lightboxItems.length) return;
  lightboxIndex = startIndex;

  if (push) {
    const id = lightboxItems[lightboxIndex]?.dataset.photoId;
    if (id) {
      history.pushState({ photoId: id }, '', buildPhotoUrl(id));
      lightboxPushedState = true;
    }
  }

  showLightboxImage();
  lightbox.classList.add('open');
  lockScroll();

  if (lightboxImage.complete) {
    flyImageIn();
  } else {
    lightboxImage.addEventListener('load', flyImageIn, { once: true });
  }
}

function closeLightbox(fromPopstate = false) {
  if (!lightbox.classList.contains('open') || lightbox.classList.contains('closing')) return;
  if (lightbox.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  const thumb = getActiveThumbImg();
  const startRect = lightboxImage.getBoundingClientRect();

  if (thumb && startRect.width && startRect.height) {
    const endRect = thumb.getBoundingClientRect();
    const scaleX = endRect.width / startRect.width;
    const scaleY = endRect.height / startRect.height;
    const dx = (endRect.left + endRect.width / 2) - (startRect.left + startRect.width / 2);
    const dy = (endRect.top + endRect.height / 2) - (startRect.top + startRect.height / 2);

    lightbox.classList.add('closing');
    lightboxImage.style.transition = `transform ${LIGHTBOX_FLY_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    lightboxImage.style.transform = `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`;

    window.setTimeout(() => {
      lightbox.classList.remove('open');
      lightbox.classList.remove('closing');
      lightboxImage.style.transition = 'none';
      lightboxImage.style.transform = 'none';
      unlockScroll();
    }, LIGHTBOX_FLY_MS);
  } else {
    lightbox.classList.remove('open');
    unlockScroll();
  }

  // The popstate handler already moved history for us (back/forward) —
  // don't touch it again, just update the UI above. Otherwise, either
  // step back out of the entry we pushed when opening (click-opened), or,
  // if this photo was the page's own URL (a shared link, nothing of ours
  // to go back to), just strip ?photo= from the current entry in place.
  if (!fromPopstate) {
    if (lightboxPushedState) {
      history.back();
    } else {
      history.replaceState(null, '', buildCleanUrl());
    }
  }
  lightboxPushedState = false;
}

function showPrev() {
  lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
  showLightboxImage();
}

function showNext() {
  lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
  showLightboxImage();
}

document.addEventListener('click', (e) => {
  const img = e.target.closest('.masonry-item img');
  if (!img) return;

  const item = img.closest('.masonry-item');
  const items = getVisibleItems(item);
  const index = items.indexOf(item);
  if (index !== -1) openLightbox(items, index);
});

// Clicking the zoomed image again returns to the grid view (no further zoom).
// Wrapped so the click Event isn't passed through as closeLightbox's own
// fromPopstate argument.
lightboxImage.addEventListener('click', () => closeLightbox());

document.querySelector('.lightbox-close').addEventListener('click', () => closeLightbox());
document.querySelector('.lightbox-prev').addEventListener('click', showPrev);
document.querySelector('.lightbox-next').addEventListener('click', showNext);

lightboxLike.addEventListener('click', () => {
  lightboxLike.classList.toggle('liked');
  const gridLikeBtn = lightboxItems[lightboxIndex]?.querySelector('.like-btn');
  if (gridLikeBtn) gridLikeBtn.classList.toggle('liked', lightboxLike.classList.contains('liked'));
});

document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') showPrev();
  if (e.key === 'ArrowRight') showNext();
});
