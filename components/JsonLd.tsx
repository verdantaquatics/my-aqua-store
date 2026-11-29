/**
 * Structured data for search engines (schema.org JSON-LD), rendered on the server.
 * "<" is escaped so text from the database can never close the script tag.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
