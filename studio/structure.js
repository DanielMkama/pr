// Folder-style navigation: Home is a flat list of featured photos; each
// other category drills down into its albums, and each album drills down
// into its photos — with category/album pre-filled on anything created
// from inside that folder, so there's nothing to remember to set by hand.

function categorySection(S, category, title) {
  return S.listItem()
    .title(title)
    .child(
      S.documentTypeList('album')
        .title(title)
        .filter('_type == "album" && category == $category')
        .params({ category })
        .defaultOrdering([{ field: 'order', direction: 'asc' }])
        .initialValueTemplates([S.initialValueTemplateItem('album-in-category', { category })])
        .child((albumId) =>
          S.list()
            .title('Album')
            .items([
              S.listItem()
                .title('Edit album name')
                .child(S.document().documentId(albumId).schemaType('album')),
              S.listItem()
                .title('Photos in this album')
                .child(
                  S.documentList()
                    .title('Photos')
                    .filter('_type == "photo" && album._ref == $albumId')
                    .params({ albumId })
                    .defaultOrdering([{ field: 'order', direction: 'asc' }])
                    .initialValueTemplates([
                      S.initialValueTemplateItem('photo-in-album', { albumId, category }),
                    ])
                ),
            ])
        )
    );
}

// Videography is a separate document type ("videoProject") from the
// photography side's "photo"/"album", so the two never mix — this just
// gives it its own top-level folder.
function videographySection(S) {
  return S.listItem()
    .title('Videography')
    .child(
      S.list()
        .title('Videography')
        .items([
          S.listItem()
            .title('All Video Projects')
            .child(
              S.documentTypeList('videoProject')
                .title('Video Projects')
                .defaultOrdering([{ field: 'order', direction: 'asc' }])
                .initialValueTemplates([S.initialValueTemplateItem('video-project')])
            ),
        ])
    );
}

function photographySection(S) {
  return S.listItem()
    .title('Photography')
    .child(
      S.list()
        .title('Photography')
        .items([
          S.listItem()
            .title('Home (Featured)')
            .child(
              S.documentList()
                .title('Featured on Home')
                .filter('_type == "photo" && featured == true')
                .defaultOrdering([{ field: 'order', direction: 'asc' }])
                .initialValueTemplates([S.initialValueTemplateItem('photo-featured')])
            ),
          S.listItem()
            .title('People')
            .child(
              S.list()
                .title('People')
                .items([categorySection(S, 'portraits', 'Portraits'), categorySection(S, 'lifestyle', 'Lifestyle')])
            ),
          categorySection(S, 'places', 'Places'),
          categorySection(S, 'things', 'Things'),
          S.divider(),
          S.listItem().title('All Albums').child(S.documentTypeList('album').title('All Albums')),
          S.listItem().title('All Photos').child(S.documentTypeList('photo').title('All Photos')),
        ])
    );
}

export const structure = (S) =>
  S.list()
    .title('Content')
    .items([photographySection(S), videographySection(S)]);

// Pre-fills category/album depending on which folder something is created
// from, so the author never has to set it manually.
export const templates = [
  {
    id: 'photo-featured',
    title: 'Photo (Featured on Home)',
    schemaType: 'photo',
    value: { featured: true },
  },
  {
    id: 'album-in-category',
    title: 'Album',
    schemaType: 'album',
    parameters: [{ name: 'category', type: 'string' }],
    value: (params) => ({ category: params.category }),
  },
  {
    id: 'photo-in-album',
    title: 'Photo (in Album)',
    schemaType: 'photo',
    parameters: [
      { name: 'albumId', type: 'string' },
      { name: 'category', type: 'string' },
    ],
    value: (params) => ({
      category: params.category,
      featured: false,
      album: { _type: 'reference', _ref: params.albumId },
    }),
  },
  {
    id: 'video-project',
    title: 'Video Project',
    schemaType: 'videoProject',
    value: {},
  },
];
