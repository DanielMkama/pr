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

// `overflow: hidden` on <body> alone doesn't reliably stop background
// scrolling on mobile Safari, which makes the page appear to jump/lose its
// position once an overlay (mobile menu, lightbox) closes. Pinning the body
// in place at its current scroll offset and restoring it on close avoids that.
let scrollLockCount = 0;
let lockedScrollY = 0;

function lockScroll() {
  if (scrollLockCount === 0) {
    lockedScrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${lockedScrollY}px`;
    document.body.style.width = '100%';
  }
  scrollLockCount += 1;
}

function unlockScroll() {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, lockedScrollY);
  }
}

function heartSvg() {
  return '<svg viewBox="0 0 24 24"><path d="M12 21s-7.2-4.6-9.8-9C.6 8.6 1.9 4.9 5.3 3.9c2-.6 4 .1 5.3 1.7l1.4 1.7 1.4-1.7c1.3-1.6 3.3-2.3 5.3-1.7 3.4 1 4.7 4.7 3.1 8.1-2.6 4.4-9.8 9-9.8 9z"/></svg>';
}

async function fetchPhotos() {
  const page = document.body.dataset.gallery || 'home';
  const baseQuery = GALLERY_QUERIES[page] || GALLERY_QUERIES.home;
  const query = encodeURIComponent(
    `${baseQuery} | order(order asc, _createdAt desc){_id, category, alt, "imageUrl": image.asset->url}`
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

function renderPhotos(photos) {
  const gallery = document.querySelector('.masonry');
  if (!gallery || !photos.length) return;

  gallery.innerHTML = '';

  photos.forEach((photo) => {
    if (!photo.imageUrl) return;

    const figure = document.createElement('figure');
    figure.className = 'masonry-item';
    if (photo.category) figure.dataset.category = photo.category;

    const img = document.createElement('img');
    img.src = `${photo.imageUrl}?w=800&auto=format`;
    img.alt = photo.alt || '';
    img.loading = 'lazy';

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

  // On the People page, a #portraits or #lifestyle hash (from a nav link
  // elsewhere on the site) pre-applies that sub-filter on load.
  const hash = window.location.hash.replace('#', '');
  if (hash === 'portraits' || hash === 'lifestyle') {
    applyFilter(hash);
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
  // The drawer covers the full screen, so there's no exposed background
  // left for a touch to scroll — a plain overflow lock is enough, and
  // unlike lockScroll() (used for the lightbox) it never moves the body
  // or touches scrollY, so there's nothing to "restore" and nothing that
  // can jump the page when the drawer closes.
  document.documentElement.classList.add('nav-locked');
}

function closeMobileNav() {
  if (mainNav.contains(document.activeElement)) {
    document.activeElement.blur();
  }
  mainNav.classList.remove('nav-open');
  mainNav.classList.remove('show-people');
  navOverlay?.classList.remove('nav-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('nav-locked');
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
let lightboxItems = [];
let lightboxIndex = 0;

function getVisibleItems() {
  return Array.from(document.querySelectorAll('.masonry-item:not(.filtered-out)'));
}

function showLightboxImage() {
  const item = lightboxItems[lightboxIndex];
  if (!item) return;

  const img = item.querySelector('img');
  lightboxImage.src = img.src;
  lightboxImage.alt = img.alt;

  const liked = item.querySelector('.like-btn')?.classList.contains('liked');
  lightboxLike.classList.toggle('liked', !!liked);
}

function openLightbox(startIndex) {
  lightboxItems = getVisibleItems();
  if (!lightboxItems.length) return;
  lightboxIndex = startIndex;
  showLightboxImage();
  lightbox.classList.add('open');
  lockScroll();
}

function closeLightbox() {
  lightbox.classList.remove('open');
  unlockScroll();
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

  const items = getVisibleItems();
  const index = items.indexOf(img.closest('.masonry-item'));
  if (index !== -1) openLightbox(index);
});

// Clicking the zoomed image again returns to the grid view (no further zoom).
lightboxImage.addEventListener('click', closeLightbox);

document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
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
