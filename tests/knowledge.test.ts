import test from 'node:test';
import assert from 'node:assert/strict';
import quynhonGraphRaw from '../public/data/quynhon-graph.json' with { type: 'json' };
import type { GraphDataset } from '../src/types/graph';
import { QUY_NHON_POIS } from '../src/data/quynhon-pois';
import { parseUserIntent } from '../src/knowledge/intentParser';
import { runExpertInference } from '../src/knowledge/inferenceEngine';
import { buildMultiStopItinerary } from '../src/knowledge/itineraryPlanner';

const quynhonGraph = quynhonGraphRaw as GraphDataset;

test('Vietnamese intent parser extracts budget, duration, and preferences accurately', () => {
  const intent = parseUserIntent(
    'Tôi có 300.000 đồng, muốn ăn hải sản và ngắm hoàng hôn trong 1 ngày ít di chuyển'
  );
  assert.equal(intent.budgetVnd, 300000);
  assert.equal(intent.durationHours, 8);
  assert.equal(intent.wantsSeafood, true);
  assert.equal(intent.wantsSunset, true);
  assert.equal(intent.wantsLowTravel, true);
});

test('Expert inference enforces budget constraint and fires IF-THEN rules', () => {
  const res = runExpertInference(
    'Ăn gì ở Quy Nhơn với 50.000 đồng?',
    QUY_NHON_POIS,
    quynhonGraph,
    'N1'
  );
  assert.equal(res.intent.budgetVnd, 50000);
  assert.ok(res.firedRules.some((r) => r.ruleId === 'R02' && r.action === 'exclude'));
  assert.ok(res.recommendedPois.every((item) => (item.poi.priceMin ?? 0) <= 50000));
});

test('Expert inference avoids already-selected duplicate POIs (R10)', () => {
  const excludedId = 'poi-eo-gio';
  const res = runExpertInference(
    'Ngắm hoàng hôn ở Quy Nhơn',
    QUY_NHON_POIS,
    quynhonGraph,
    'N1',
    null,
    [excludedId]
  );
  assert.ok(res.firedRules.some((r) => r.ruleId === 'R10' && r.status === 'triggered'));
  assert.ok(res.recommendedPois.every((r) => r.poi.id !== excludedId));
});

test('Expert inference triggers R09 warning when weather is rainy', () => {
  const res = runExpertInference(
    'Lập lịch trình tham quan Quy Nhơn',
    QUY_NHON_POIS,
    quynhonGraph,
    'N1',
    { isRainy: true, description: 'Mưa rào' }
  );
  assert.ok(res.firedRules.some((r) => r.ruleId === 'R09' && r.status === 'triggered'));
});

test('Multi-stop itinerary computes real A* legs without duplicate stops', () => {
  const stops = [
    QUY_NHON_POIS.find((p) => p.id === 'poi-ngo-van-so')!,
    QUY_NHON_POIS.find((p) => p.id === 'poi-thap-doi')!,
    QUY_NHON_POIS.find((p) => p.id === 'poi-ghenh-rang')!,
  ];
  const itin = buildMultiStopItinerary(quynhonGraph, 'N1', stops);
  assert.equal(itin.stops.length, 3);
  assert.equal(itin.legs.length, 3);
  assert.ok(itin.totalDistanceMeters > 0);
  assert.ok(itin.legs.every((l) => l.found));
});
