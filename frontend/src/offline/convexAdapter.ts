import { convex } from '../convexClient';
import { api } from '../../../convex/functions/_generated/api';
import type { OutboxItem } from './schema';

export const convexAdapter = {
  async pullAll(gardenId: string) {
    if (gardenId.startsWith('local-')) {
      return { garden: null, areas: [], beds: [], placements: [], cropTargets: [], crops: [] } as const;
    }

    const [garden, areas, beds, placements, cropTargets, crops] = await Promise.all([
      convex.query(api.gardens.get, { id: gardenId as any }).catch(() => null),
      convex.query(api.areas.listAreasForGarden, { gardenId }).catch(() => []),
      convex.query(api.beds.listBedsForGarden, { gardenId }).catch(() => []),
      convex.query(api.placements.listPlacementsForGarden, { gardenId }).catch(() => []),
      convex.query(api.cropTargets.listTargetsForGarden, { gardenId }).catch(() => []),
      convex.query(api.crops.listCrops, {}).catch(() => []),
    ]);

    return { garden, areas, beds, placements, cropTargets, crops } as const;
  },

  async resetDemoData() {
    return convex.mutation(api.demo.resetDemoData, {});
  },

  async applyOutboxItem(item: OutboxItem) {
    const payload = JSON.parse(item.payloadJson) as Record<string, any>;
    switch (item.entityType) {
      case 'areas': {
        if (item.opType === 'upsert') {
          const area = payload.area as { id: string; gardenId: string; name: string; kind: string; layout?: any };
          if (!area) throw new Error('Missing area payload');
          if (area.id.startsWith('local-')) {
            const created = await convex.mutation(api.areas.createArea, {
              gardenId: area.gardenId,
              name: area.name,
              kind: area.kind as any,
            });
            if (!created?._id) return { ok: true, remoteId: undefined } as const;
            if (area.layout) {
              await convex.mutation(api.areas.updateArea, {
                areaId: created._id,
                layout: area.layout,
              });
            }
            return { ok: true, remoteId: created._id as string } as const;
          }

          await convex.mutation(api.areas.updateArea, {
            areaId: area.id as any,
            name: area.name,
            kind: area.kind as any,
            layout: area.layout,
          });
          return { ok: true, remoteId: area.id } as const;
        }
        if (item.opType === 'delete') {
          await convex.mutation(api.areas.deleteArea, { areaId: payload.areaId as any });
          return { ok: true, remoteId: payload.areaId } as const;
        }
        break;
      }
      case 'beds': {
        if (item.opType === 'upsert') {
          const bed = payload.bed as { id: string; name?: string; widthFt?: number; lengthFt?: number; origin?: any; orientationDeg?: number; areaId?: string };
          if (!bed) throw new Error('Missing bed payload');
          await convex.mutation(api.beds.updateBed, {
            bedId: bed.id as any,
            name: bed.name,
            widthFt: bed.widthFt,
            lengthFt: bed.lengthFt,
            origin: bed.origin,
            orientationDeg: bed.orientationDeg,
            areaId: bed.areaId ?? '',
          });
          return { ok: true, remoteId: bed.id } as const;
        }
        break;
      }
      case 'placements': {
        if (item.opType === 'applyPlacement') {
          await convex.mutation(api.placements.upsertPlacement, payload as any);
          return { ok: true } as const;
        }
        if (item.opType === 'removePlacement') {
          await convex.mutation(api.placements.removePlacement, payload as any);
          return { ok: true } as const;
        }
        break;
      }
      case 'cropTargets': {
        if (item.opType === 'upsertTarget') {
          await convex.mutation(api.cropTargets.upsertTarget, payload as any);
          return { ok: true } as const;
        }
        break;
      }
      default:
        break;
    }

    return { ok: false, remoteId: undefined } as const;
  },
};
