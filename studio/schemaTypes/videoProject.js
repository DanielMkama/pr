export default {
  name: 'videoProject',
  title: 'Video Project',
  type: 'document',
  fields: [
    {
      name: 'title',
      title: 'Title',
      type: 'string',
      description: 'Shown as the project name on the Videography pages (e.g. "Nike — Run").',
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title' },
      description: 'Used in the project page URL. Click "Generate" after setting the title.',
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'order',
      title: 'Order',
      type: 'number',
      description: 'Lower numbers show first in the Videography home slideshow and Index.',
    },
    {
      name: 'description',
      title: 'Description',
      type: 'text',
    },
    {
      name: 'role',
      title: 'Role',
      type: 'string',
      description: 'e.g. "Director"',
    },
    {
      name: 'credits',
      title: 'Credits',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'credit',
          fields: [
            { name: 'role', title: 'Role', type: 'string' },
            { name: 'name', title: 'Name', type: 'string' },
          ],
          preview: {
            select: { title: 'name', subtitle: 'role' },
          },
        },
      ],
    },
    {
      name: 'cast',
      title: 'Cast',
      type: 'string',
    },
    {
      name: 'media',
      title: 'Media',
      description: 'The project\'s main media, in order. The first item is used as its slide on the Videography home page.',
      type: 'array',
      of: [
        { type: 'image', name: 'image', title: 'Image' },
        {
          type: 'file',
          name: 'file',
          title: 'Video file',
          options: { accept: 'video/*' },
        },
        {
          type: 'object',
          name: 'videoUrl',
          title: 'YouTube/Vimeo link',
          fields: [{ name: 'url', title: 'URL', type: 'url' }],
          preview: {
            select: { title: 'url' },
          },
        },
      ],
    },
    {
      name: 'outtakes',
      title: 'Outtakes',
      description: 'Extra stills/clips shown lower on the project page.',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'outtakeImage',
          title: 'Outtake image',
          fields: [
            { name: 'image', title: 'Image', type: 'image' },
            {
              name: 'orientation',
              title: 'Orientation',
              type: 'string',
              options: { list: ['portrait', 'landscape', 'square'] },
            },
          ],
          preview: {
            select: { media: 'image', subtitle: 'orientation' },
          },
        },
        {
          type: 'object',
          name: 'outtakeVideo',
          title: 'Outtake video',
          fields: [
            { name: 'video', title: 'Video file', type: 'file', options: { accept: 'video/*' } },
            {
              name: 'orientation',
              title: 'Orientation',
              type: 'string',
              options: { list: ['portrait', 'landscape', 'square'] },
            },
          ],
          preview: {
            select: { subtitle: 'orientation' },
          },
        },
      ],
    },
  ],
  preview: {
    select: { title: 'title', subtitle: 'role' },
  },
};
