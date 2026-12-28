// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('@/lib/analytics/track', () => ({ track }));

const { handleClick, labelSlug, socialNetworkOf } = await import('@/components/analytics/click-tracker');

function click(html: string, selector: string) {
  document.body.innerHTML = html;
  const el = document.querySelector(selector);
  if (!el) throw new Error(`missing ${selector}`);
  handleClick({ target: el } as unknown as MouseEvent);
}

describe('click tracker', () => {
  beforeEach(() => {
    track.mockReset();
    window.history.replaceState(null, '', '/services');
  });

  it('reports a phone link by page area only, never the number', () => {
    click('<footer><a href="tel:+910000000000">Call</a></footer>', 'a');
    expect(track).toHaveBeenCalledWith('phone_click', { area: 'footer' });
  });

  it('reports an email link without the address', () => {
    click('<main><a href="mailto:support@example.com">Mail</a></main>', 'a');
    expect(track).toHaveBeenCalledWith('email_click', { area: 'main' });
  });

  it('reports social profile links by network', () => {
    click('<footer><a href="https://www.instagram.com/x/">IG</a></footer>', 'a');
    expect(track).toHaveBeenCalledWith('social_click', { network: 'instagram', area: 'footer' });
  });

  it('reports internal links by path, without the query string or hash', () => {
    click('<header><nav><a href="/documents/affidavits?q=rahul#top"><span>Docs</span></a></nav></header>', 'span');
    expect(track).toHaveBeenCalledWith('link_click', { area: 'header', link_path: '/documents/affidavits' });
  });

  it('ignores same-page anchors and other outbound links', () => {
    click('<a href="#main">Skip</a>', 'a');
    click('<main><a href="/services#faq">FAQ</a></main>', 'a');
    click('<footer><a href="https://www.blogspage.com/">Blogspage</a></footer>', 'a');
    expect(track).not.toHaveBeenCalled();
  });

  it('reports buttons by label slug, and skips submit buttons', () => {
    click('<form><button type="button">Next step</button></form>', 'button');
    expect(track).toHaveBeenCalledWith('button_click', { area: 'form', button_label: 'next-step' });
    track.mockReset();
    click('<form><button type="submit">Send enquiry</button></form>', 'button');
    expect(track).not.toHaveBeenCalled();
  });

  it('marks clicks inside a dialog', () => {
    click('<main><div role="dialog"><button type="button" aria-label="Copy summary">x</button></div></main>', 'button');
    expect(track).toHaveBeenCalledWith('button_click', { area: 'dialog', button_label: 'copy-summary' });
  });
});

describe('labelSlug', () => {
  it('slugs Latin letters and drops anything with digits or @', () => {
    expect(labelSlug('  Send   enquiry ')).toBe('send-enquiry');
    expect(labelSlug("I don't have this")).toBe('i-don-t-have-this');
    expect(labelSlug('Remove party 2')).toBe('');
    expect(labelSlug('a@b.com')).toBe('');
    expect(labelSlug('తెలుగు')).toBe('');
    expect(labelSlug('word '.repeat(10))).toBe('');
  });
});

describe('socialNetworkOf', () => {
  it('maps the profile hosts', () => {
    expect(socialNetworkOf('www.facebook.com')).toBe('facebook');
    expect(socialNetworkOf('m.facebook.com')).toBe('facebook');
    expect(socialNetworkOf('instagram.com')).toBe('instagram');
    expect(socialNetworkOf('example.com')).toBeUndefined();
  });
});
