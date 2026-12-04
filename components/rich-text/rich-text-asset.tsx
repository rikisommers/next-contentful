import Image from 'next/image'

interface RichTextLinkedAsset {
  sys: { id: string };
  url?: string;
  description?: string;
}

interface RichTextAssetProps {
  /** Contentful asset id referenced by the rich-text node */
  id: string;
  /** Linked assets from the rich-text `links.assets.block` */
  assets?: RichTextLinkedAsset[] | null;
}

export default function RichTextAsset({ id, assets }: RichTextAssetProps) {
  const asset = assets?.find((asset) => asset.sys.id === id)

  if (asset?.url) {
    return (
      <div className="relative w-full" style={{ aspectRatio: '16/9' }}>
        <Image src={asset.url} fill alt={asset.description || ''} sizes="(max-width: 768px) 100vw, 800px" />
      </div>
    )
  }

  return null
}
