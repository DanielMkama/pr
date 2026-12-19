export default {
  name: 'photo',
  title: 'Photo',
  type: 'document',
  fields: [
    {
      name: 'image',
      title: 'Image',
      type: 'image',
      options: { hotspot: true },
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'alt',
      title: 'Alt text',
      type: 'string',
      description: 'Short description for accessibility / SEO.',
    },
    {
      name: 'category',
      title: 'Category',
      type: 'string',
      description: 'Portraits and Lifestyle both nest under the "People" nav item on the site.',
      options: {
        list: [
          { title: 'People (general)', value: 'people' },
          { title: 'People — Portraits', value: 'portraits' },
          { title: 'People — Lifestyle', value: 'lifestyle' },
          { title: 'Places', value: 'places' },
          { title: 'Things', value: 'things' },
        ],
        layout: 'radio',
      },
    },
    {
      name: 'album',
      title: 'Album',
      type: 'string',
      description: 'Groups photos of the same place, thing or person/session together. Give every shot that belongs together the exact same text here (e.g. "Eiffel Tower, Paris") — the lightbox will then only flip through photos sharing this value. Leave blank to fall back to grouping by Category.',
    },
    {
      name: 'order',
      title: 'Order',
      type: 'number',
      description: 'Lower numbers show first in the gallery.',
    },
    {
      name: 'featured',
      title: 'Featured on home page',
      type: 'boolean',
      description: 'Turn this on to include the photo in the curated home page selection, regardless of category.',
      initialValue: false,
    },
  ],
  preview: {
    select: { title: 'alt', media: 'image', category: 'category', album: 'album' },
    prepare({ title, media, category, album }) {
      return {
        title,
        media,
        subtitle: [category, album].filter(Boolean).join(' · '),
      };
    },
  },
};
