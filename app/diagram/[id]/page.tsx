import { Editor } from "@/components/editor/editor"

export default async function DiagramPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <Editor diagramId={id} />
}
