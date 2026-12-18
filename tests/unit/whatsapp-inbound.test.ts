import { describe, expect, it } from 'vitest';
import { MAX_FORWARDED_TEXT, classifyInbound, isStopKeyword } from '@/lib/domain/whatsapp/inbound';

type Json = Record<string, unknown>;

const textMessage = (body: string, patch: Json = {}): Json => ({
  id: 'wamid.AAA',
  from: '919876543210',
  type: 'text',
  timestamp: '1700000000',
  text: { body },
  ...patch,
});

const webhook = (value: Json): Json => ({
  object: 'whatsapp_business_account',
  entry: [{ id: '1', changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', ...value } }] }],
});

describe('isStopKeyword', () => {
  it.each(['STOP', 'stop', 'Stop.', '  stop  ', 'stop!!', 'Stop all', 'STOPALL', 'unsubscribe', 'Opt out', 'optout', 'QUIT'])(
    'accepts %j',
    (text) => expect(isStopKeyword(text)).toBe(true),
  );

  it.each(['please stop calling', 'do not stop', 'cancel', 'end', 'stopping', '', 'stop and call me'])(
    'rejects %j',
    (text) => expect(isStopKeyword(text)).toBe(false),
  );
});

describe('classifyInbound: text and stop', () => {
  it('classifies STOP in any case as a stop event with digits only', () => {
    const events = classifyInbound(webhook({ messages: [textMessage('stOp')] }));
    expect(events).toEqual([{ kind: 'stop', messageId: 'wamid.AAA', from: '919876543210' }]);
  });

  it('strips a leading "+" and separators from the sender', () => {
    const events = classifyInbound(webhook({ messages: [textMessage('STOP', { from: '+91 98765-43210' })] }));
    expect(events).toEqual([{ kind: 'stop', messageId: 'wamid.AAA', from: '919876543210' }]);
  });

  it('classifies other text as a text event, sanitised and multi-line', () => {
    const body = 'Hello\u202E  there\u200B\n\n\n\nCall me\tat 5\u00A0pm';
    const events = classifyInbound(webhook({ messages: [textMessage(body)] }));
    expect(events).toEqual([{ kind: 'text', messageId: 'wamid.AAA', from: '919876543210', text: 'Hello there\n\nCall me at 5 pm' }]);
  });

  it('cuts long text to MAX_FORWARDED_TEXT code points', () => {
    const events = classifyInbound(webhook({ messages: [textMessage('😀'.repeat(MAX_FORWARDED_TEXT + 50))] }));
    expect(events).toHaveLength(1);
    const event = events[0];
    expect(event?.kind === 'text' && Array.from(event.text).length).toBe(MAX_FORWARDED_TEXT);
  });

  it('skips non-text messages, empty text, text-less text messages and bad senders', () => {
    const events = classifyInbound(
      webhook({
        messages: [
          { id: 'a', from: '919876543210', type: 'image', image: { id: 'x' } },
          textMessage('   \u200B  '),
          { id: 'b', from: '919876543210', type: 'text' },
          textMessage('hi', { from: '12345' }),
          textMessage('hi', { from: 'not-a-number' }),
          textMessage('hi', { from: '1'.repeat(16) }),
          { id: '', from: '919876543210', type: 'text', text: { body: 'x' } },
          'garbage',
          null,
        ],
      }),
    );
    expect(events).toEqual([]);
  });

  it('keeps events in order across several messages, entries and changes', () => {
    const body = {
      entry: [
        { changes: [{ value: { messages: [textMessage('first', { id: 'm1' }), textMessage('STOP', { id: 'm2' })] } }] },
        { changes: [{ value: { messages: [textMessage('third', { id: 'm3' })] } }] },
      ],
    };
    expect(classifyInbound(body).map((e) => (e.kind === 'status' ? e.status : e.messageId))).toEqual(['m1', 'm2', 'm3']);
  });

  it('ignores unknown fields everywhere', () => {
    const body = webhook({
      metadata: { display_phone_number: '1', phone_number_id: '2' },
      contacts: [{ profile: { name: 'Asha' }, wa_id: '919876543210' }],
      messages: [{ ...textMessage('hello'), context: { id: 'z' }, extra: { deep: [1, 2] } }],
      brand_new_field: true,
    });
    expect(classifyInbound(body)).toEqual([{ kind: 'text', messageId: 'wamid.AAA', from: '919876543210', text: 'hello' }]);
  });
});

describe('classifyInbound: status', () => {
  const status = (patch: Json): Json => ({ id: 'wamid.S', recipient_id: '919876543210', timestamp: '1', ...patch });

  it.each(['sent', 'delivered', 'read'])('classifies %s without PII', (name) => {
    const events = classifyInbound(webhook({ statuses: [status({ status: name })] }));
    expect(events).toEqual([{ kind: 'status', status: name }]);
    expect(JSON.stringify(events)).not.toContain('9198765');
  });

  it('keeps the first error code of a failed status, as a string', () => {
    const events = classifyInbound(
      webhook({ statuses: [status({ status: 'failed', errors: [{ code: 131056, title: 'Pair rate limit hit' }, { code: 1 }] })] }),
    );
    expect(events).toEqual([{ kind: 'status', status: 'failed', errorCode: '131056' }]);
  });

  it('accepts a string error code and omits errorCode when none is given', () => {
    expect(classifyInbound(webhook({ statuses: [status({ status: 'failed', errors: [{ code: '131026' }] })] }))).toEqual([
      { kind: 'status', status: 'failed', errorCode: '131026' },
    ]);
    expect(classifyInbound(webhook({ statuses: [status({ status: 'failed', errors: [] })] }))).toEqual([{ kind: 'status', status: 'failed' }]);
    expect(classifyInbound(webhook({ statuses: [status({ status: 'failed', errors: [{}] })] }))).toEqual([{ kind: 'status', status: 'failed' }]);
  });

  it('skips unknown statuses and malformed items', () => {
    expect(classifyInbound(webhook({ statuses: [status({ status: 'deleted' }), status({ status: 5 }), 'x', null] }))).toEqual([]);
  });

  it('returns messages before statuses when a change carries both', () => {
    const events = classifyInbound(webhook({ statuses: [status({ status: 'read' })], messages: [textMessage('hi')] }));
    expect(events.map((e) => e.kind)).toEqual(['text', 'status']);
  });
});

describe('classifyInbound: malformed bodies', () => {
  it.each([
    ['null', null],
    ['a string', 'x'],
    ['an array', []],
    ['an empty object', {}],
    ['entry that is not an array', { entry: 'x' }],
    ['changes that is not an array', { entry: [{ changes: 5 }] }],
    ['a change without value', { entry: [{ changes: [{ field: 'messages' }] }] }],
    ['a value of the wrong type', { entry: [{ changes: [{ value: 'x' }] }] }],
    ['an entry without changes', { entry: [{ id: '1' }] }],
  ])('returns no events for %s', (_name, body) => {
    expect(classifyInbound(body)).toEqual([]);
  });
});
