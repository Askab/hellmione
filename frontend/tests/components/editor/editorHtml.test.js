import { describe, expect, it } from 'vitest';
import { isEditorEmpty, messageToEditorHtml, serializeEditor, toEditorHtml } from '../../../src/components/editor/editorHtml';

describe('editor HTML', () => {
  it('keeps the editor formatting', () => {
    const html = '<b>a</b><i>b</i><u>c</u><s>d</s><sub>e</sub><sup>f</sup><br><span style="color: red;">g</span>';
    expect(toEditorHtml(html)).toBe(html);
  });

  it('drops other tags, attributes and scripts', () => {
    expect(toEditorHtml('<p onclick="x()">a</p><a href="https://x.dev">b</a><img src=x onerror=1><script>1</script>')).toBe('ab');
  });

  it('limits font sizes and families to the editor options', () => {
    expect(toEditorHtml('<span style="font-size: 30px; color: blue;">a</span>')).toBe('<span style="color: blue;">a</span>');
    expect(toEditorHtml('<span style="font-size: 22px;">a</span>')).toBe('<span style="font-size: 22px;">a</span>');
    expect(toEditorHtml("<span style=\"font-family: 'pricedown', serif;\">a</span>")).toBe(
      '<span style="font-family: Pricedown;">a</span>',
    );
    expect(toEditorHtml('<span style="font-family: Wingdings;">a</span>')).toBe('<span>a</span>');
  });

  it('removes styles from non-span elements', () => {
    expect(toEditorHtml('<b style="color: red;">a</b>')).toBe('<b>a</b>');
  });

  it('turns stored paragraphs into line breaks', () => {
    expect(messageToEditorHtml('<p>one<br>two</p><p>three <a href="https://x.dev">link</a></p>')).toBe(
      'one<br>two<br><br>three link',
    );
  });

  it('serializes without trailing line breaks and detects empty content', () => {
    const root = document.createElement('div');
    root.innerHTML = 'hi<br><br>';
    expect(serializeEditor(root)).toBe('hi');

    root.innerHTML = '<b> </b><br>';
    expect(isEditorEmpty(root)).toBe(true);
  });

  it('keeps custom emoticons only and converts legacy file links', () => {
    expect(toEditorHtml('<img src="/api/files/2" alt=":troll:" class="custom-emoticon" onerror="x()">')).toBe(
      '<img src="/api/files/2" alt=":troll:" class="custom-emoticon">',
    );
    expect(toEditorHtml('<img src="/file/preview/7" class="custom-emoticon">')).toBe(
      '<img src="/api/files/7" alt="" class="custom-emoticon">',
    );
    expect(toEditorHtml('<img src="https://x.test/a.png" class="custom-emoticon"><img src="/api/files/2">')).toBe('');
  });

  it('does not treat emoticon-only content as empty', () => {
    const root = document.createElement('div');
    root.innerHTML = '<img src="/api/files/2" class="custom-emoticon">';
    expect(isEditorEmpty(root)).toBe(false);
  });
});
