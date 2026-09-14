import { useEffect, useRef } from 'react'
import Editor, { type Monaco, type OnMount } from '@monaco-editor/react'
import type * as monacoEditor from 'monaco-editor'
import { useAppStore } from '@/store/appStore'

export function MonacoSQLPreview(): JSX.Element {
  const { sqlPreview, issues } = useAppStore()
  const editorRef = useRef<monacoEditor.editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<Monaco | null>(null)

  const handleMount: OnMount = (editor, monaco): void => {
    editorRef.current = editor
    monacoRef.current = monaco
  }

  useEffect(() => {
    const editor = editorRef.current
    const monaco = monacoRef.current
    if (!editor || !monaco) return
    const model = editor.getModel()
    if (!model) return

    monaco.editor.setModelMarkers(
      model,
      'acde',
      issues.map((i) => ({
        startLineNumber: 1,
        endLineNumber: 1,
        startColumn: 1,
        endColumn: 200,
        message: `[${i.field}] ${i.message}`,
        severity:
          i.severity === 'error'
            ? monaco.MarkerSeverity.Error
            : monaco.MarkerSeverity.Warning
      }))
    )
  }, [issues])

  return (
    <div className="flex h-48 flex-col border-t bg-card">
      <div className="flex justify-between border-b px-3 py-1 text-[10px] uppercase text-muted-foreground">
        <span>SQL Preview</span>
        <span>
          {issues.filter((i) => i.severity === 'error').length} err /{' '}
          {issues.filter((i) => i.severity === 'warning').length} warn
        </span>
      </div>
      <div className="flex-1">
        <Editor
          height="100%"
          defaultLanguage="sql"
          theme="vs-dark"
          value={sqlPreview || '-- выберите запись для редактирования'}
          onMount={handleMount}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 12,
            lineNumbers: 'off',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            scrollbar: { vertical: 'auto', horizontal: 'hidden' }
          }}
        />
      </div>
    </div>
  )
}