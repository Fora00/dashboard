import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveTextFile, shareFile, shareOrCopy } from './share'

function stubNav(nav: Record<string, unknown>) {
  vi.stubGlobal('navigator', nav)
}
afterEach(() => vi.unstubAllGlobals())

const abort = () => Object.assign(new Error('x'), { name: 'AbortError' })

describe('shareOrCopy', () => {
  it('shares when the sheet is available', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    stubNav({ share })
    expect(await shareOrCopy('hi', { title: 't' })).toBe('shared')
    expect(share).toHaveBeenCalledWith({ text: 'hi', title: 't' })
  })
  it('reports a dismissed sheet as cancelled without copying', async () => {
    const writeText = vi.fn()
    stubNav({ share: vi.fn().mockRejectedValue(abort()), clipboard: { writeText } })
    expect(await shareOrCopy('hi')).toBe('cancelled')
    expect(writeText).not.toHaveBeenCalled()
  })
  it('falls back to the clipboard on other share errors', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubNav({ share: vi.fn().mockRejectedValue(new Error('NotAllowed')), clipboard: { writeText } })
    expect(await shareOrCopy('hi', { url: 'https://u' })).toBe('copied')
    expect(writeText).toHaveBeenCalledWith('hi\nhttps://u')
  })
  it('copies when there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubNav({ clipboard: { writeText } })
    expect(await shareOrCopy('hi')).toBe('copied')
  })
})

describe('shareFile', () => {
  const file = new File(['a'], 'a.txt')
  it('is unsupported without canShare', async () => {
    stubNav({ share: vi.fn() })
    expect(await shareFile(file)).toBe('unsupported')
  })
  it('shares and maps abort to cancelled', async () => {
    stubNav({ share: vi.fn().mockResolvedValue(undefined), canShare: () => true })
    expect(await shareFile(file, 't')).toBe('shared')
    stubNav({ share: vi.fn().mockRejectedValue(abort()), canShare: () => true })
    expect(await shareFile(file)).toBe('cancelled')
  })
})

describe('saveTextFile', () => {
  it('shares the file when the sheet takes files', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    stubNav({ share, canShare: () => true })
    expect(await saveTextFile('# x', 'a.md')).toBe('shared')
    const arg = share.mock.calls[0]![0] as { files: File[] }
    expect(arg.files[0]!.name).toBe('a.md')
  })
  it('does not download when the sheet is dismissed', async () => {
    stubNav({ share: vi.fn().mockRejectedValue(abort()), canShare: () => true })
    const create = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: vi.fn() })
    expect(await saveTextFile('# x', 'a.md')).toBe('cancelled')
    expect(create).not.toHaveBeenCalled()
  })
  it('downloads when files cannot be shared', async () => {
    stubNav({})
    const create = vi.fn().mockReturnValue('blob:x')
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: vi.fn() })
    const click = vi.fn()
    const a = { click, remove: vi.fn(), href: '', download: '', rel: '', style: {} }
    vi.stubGlobal('document', { createElement: () => a, body: { appendChild: vi.fn() } })
    expect(await saveTextFile('# x', 'a.md')).toBe('downloaded')
    expect(a.download).toBe('a.md')
    expect(click).toHaveBeenCalled()
  })
})
