const SANITY_PROJECT_ID = 'vfppkkyz';
const SANITY_DATASET = 'production';
const SANITY_API_VERSION = '2024-01-01';

function heartSvg() {
  return '<svg viewBox="0 0 24 24"><path d="M12 21s-7.2-4.6-9.8-9C.6 8.6 1.9 4.9 5.3 3.9c2-.6 4 .1 5.3 1.7l1.4 1.7 1.4-1.7c1.3-1.6 3.3-2.3 5.3-1.7 3.4 1 4.7 4.7 3.1 8.1-2.6 4.4-9.8 9-9.8 9z"/></svg>';
}

async function fetchPhotos() {
  const query = encodeURIComponent(
    '*[_type == "photo"] | order(order asc, _createdAt desc){_id, category, alt, "imageUrl": image.asset->url}'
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

const subscribeForm = document.querySelector('.subscribe-form');
if (subscribeForm) {
  subscribeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    subscribeForm.reset();
  });
}
