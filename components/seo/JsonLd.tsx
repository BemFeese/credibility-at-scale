/**
 * Renders one or more schema.org JSON-LD blocks.
 *
 * `<` is escaped so a value can never close the script element early. The data
 * is built server-side from published records and supplied constants only.
 */
export function JsonLd({
  data,
}: {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
}) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
