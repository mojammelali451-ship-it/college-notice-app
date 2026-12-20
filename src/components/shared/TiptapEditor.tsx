import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import { Bold, Italic, List, ListOrdered, Link as LinkIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

export function TiptapEditor({ value, onChange, placeholder }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({}),
      Link.configure({ openOnClick: false }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'tiptap min-h-[200px] p-3 focus:outline-none',
        'aria-label': placeholder ?? 'Notice body',
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

  if (!editor) return null

  const btn = (active: boolean) =>
    cn(
      'p-2 rounded-md hover:bg-bg',
      active ? 'bg-primary-50 text-primary' : 'text-muted',
    )

  return (
    <div className="border border-line rounded-md bg-white overflow-hidden">
      <div className="flex items-center gap-1 border-b border-line p-1">
        <button
          type="button"
          aria-label="Bold"
          className={btn(editor.isActive('bold'))}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Italic"
          className={btn(editor.isActive('italic'))}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Bullet list"
          className={btn(editor.isActive('bulletList'))}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Numbered list"
          className={btn(editor.isActive('orderedList'))}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Add link"
          className={btn(editor.isActive('link'))}
          onClick={() => {
            const url = window.prompt('URL')
            if (url) editor.chain().focus().setLink({ href: url }).run()
            else editor.chain().focus().unsetLink().run()
          }}
        >
          <LinkIcon className="size-4" />
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
