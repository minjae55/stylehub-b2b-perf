export function productThumbnailUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/^(\/demo\/products\/)(?!thumb\/)([^?#]+)\.(?:jpg|jpeg)(.*)$/i);
  if (!match) return url;
  return `${match[1]}thumb/${match[2]}.webp${match[3]}`;
}

const DEMO_PRODUCT_KEY = /^\/demo\/products\/((?:top-[1-9]|bottom-[1-8]|dress-[1-5]|outer-[1-6]|knit-[1-5]|bag-[1-5]|shoes-[1-7]|acc-[1-5]|sport-[1-3]))\.jpg(?:[?#].*)?$/;

// 데모 상품만 착용 사진이 있다
export function productModelImageUrl(url: string | null | undefined): string | null {
  const match = url ? DEMO_PRODUCT_KEY.exec(url) : null;
  return match ? `/demo/products/${match[1]}-model.webp` : null;
}
