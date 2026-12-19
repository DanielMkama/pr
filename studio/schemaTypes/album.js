export default {
  name: 'album',
  title: 'Album',
  type: 'document',
  fields: [
    {
      name: 'title',
      title: 'Title',
      type: 'string',
      description: 'Shown in the lightbox (e.g. "Eiffel Tower, Paris"). Edit it here and every photo in this album updates at once.',
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'category',
      title: 'Category',
      type: 'string',
      options: {
        list: [
          { title: 'People — Portraits', value: 'portraits' },
          { title: 'People — Lifestyle', value: 'lifestyle' },
          { title: 'Places', value: 'places' },
          { title: 'Things', value: 'things' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'order',
      title: 'Order',
      type: 'number',
      description: 'Lower numbers show first when albums are listed in the Studio.',
    },
  ],
  preview: {
    select: { title: 'title', subtitle: 'category' },
  },
};
