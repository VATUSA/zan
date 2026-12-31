// Photo lookup for the home page. Images live in src/assets/photos and are matched by file name
// (quote.jpg, join.jpg, glacier.jpg ...). See the README in that folder.
const found = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const photos = Object.fromEntries(
  Object.entries(found).map(([path, url]) => [path.split('/').pop().replace(/\.[^.]+$/, ''), url])
)

export const photoUrl = (name) => photos[name] || null
