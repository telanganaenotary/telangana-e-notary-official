import { describe, expect, it } from 'vitest';
import { CoreServiceContent } from '@/lib/domain/services/content-schema';
import { SERVICE_KEYS, type ServiceKey } from '@/lib/domain/services/keys';
import type { ServiceContentRepository } from '@/lib/ports/service-content-repository';

type MakeRepo = () => ServiceContentRepository | Promise<ServiceContentRepository>;

export interface PausedVariant {
  /** A repository in which `key` is paused (isActive: false). */
  readonly make: MakeRepo;
  readonly key: ServiceKey;
}

/**
 * Port contract for ServiceContentRepository (docs/03 A3, docs/07 A1). Run it against every adapter.
 * `paused` is optional: pass a repository that has one paused service to also check that paused
 * services stay listed and fetchable (their pages stay 200).
 */
export function describeServiceContentRepository(name: string, makeRepo: MakeRepo, paused?: PausedVariant): void {
  describe(`ServiceContentRepository contract: ${name}`, () => {
    it('listAll returns exactly 8 valid entries, one per service key', async () => {
      const list = await (await makeRepo()).listAll();
      expect(list).toHaveLength(8);
      expect([...list.map((s) => s.key)].sort()).toEqual([...SERVICE_KEYS].sort());
      for (const service of list) {
        const result = CoreServiceContent.safeParse(service);
        expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
        expect(['sanity', 'fallback']).toContain(service.source);
      }
    });

    it('listAll is sorted by displayOrder, then SERVICE_KEYS order', async () => {
      const list = await (await makeRepo()).listAll();
      const sorted = [...list].sort(
        (a, b) => a.displayOrder - b.displayOrder || SERVICE_KEYS.indexOf(a.key) - SERVICE_KEYS.indexOf(b.key),
      );
      expect(list.map((s) => s.key)).toEqual(sorted.map((s) => s.key));
    });

    it('getByKey returns the matching entry for every key', async () => {
      const repo = await makeRepo();
      const list = await repo.listAll();
      for (const key of SERVICE_KEYS) {
        const found = await repo.getByKey(key);
        expect(found?.key).toBe(key);
        expect(found).toEqual(list.find((s) => s.key === key));
      }
    });

    it('getByKey returns undefined for an unknown key', async () => {
      const repo = await makeRepo();
      expect(await repo.getByKey('not-a-service' as ServiceKey)).toBeUndefined();
      expect(await repo.getByKey('' as ServiceKey)).toBeUndefined();
    });

    it('never throws, including on repeated calls', async () => {
      const repo = await makeRepo();
      await expect(
        Promise.all([repo.listAll(), repo.listAll(), repo.getByKey('affidavit'), repo.getByKey('x' as ServiceKey)]),
      ).resolves.toBeDefined();
    });

    if (paused) {
      it('includes paused services in listAll and getByKey', async () => {
        const repo = await paused.make();
        const list = await repo.listAll();
        expect(list).toHaveLength(8);
        expect(list.find((s) => s.key === paused.key)?.isActive).toBe(false);
        expect((await repo.getByKey(paused.key))?.isActive).toBe(false);
      });
    }
  });
}
