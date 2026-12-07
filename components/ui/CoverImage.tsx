import Image from "next/image";

/**
 * The supplied cover artwork is the only hero image on the site. Dimensions are
 * explicit to reserve layout space; the alt text describes the asset, not a
 * publisher claim.
 */
export function CoverImage({
  priority = false,
  sizes = "(min-width: 1024px) 360px, (min-width: 640px) 340px, 80vw",
}: {
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src="/images/book-cover-3d.jpg"
      alt="Official 3-D cover mock-up of Credibility at Scale: The Institutional Foundations of Development Finance by Barth T. Feese."
      width={512}
      height={768}
      priority={priority}
      sizes={sizes}
      style={{ width: "100%", height: "auto" }}
    />
  );
}
