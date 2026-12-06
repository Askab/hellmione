export const gif = (id, extra = {}) => ({
  id: String(id),
  title: `Gif ${id}`,
  url: `https://static.klipy.com/${id}/hd`,
  preview_url: `https://static.klipy.com/${id}/sm`,
  poster_url: `https://static.klipy.com/${id}/poster`,
  width: 4,
  height: 3,
  ...extra,
});
