export function productThumbnailUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/^(\/demo\/products\/)(?!thumb\/)([^?#]+)\.(?:jpg|jpeg)(.*)$/i);
  if (!match) return url;
  return `${match[1]}thumb/${match[2]}.webp${match[3]}`;
}
