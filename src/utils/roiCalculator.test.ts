import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBreakEvenLookupTable,
  buildProfitMatrix,
  calculateCreatorRoi,
  DEFAULT_INPUTS,
  exportRecordsToCsv,
} from './roiCalculator';
import type { SavedRecord } from '../types/calculator';

test('screenshot example: 30% commission, 20% refund, 10% service fee => 1 / 0.3 / 0.8 / 0.9', () => {
  const res = calculateCreatorRoi(DEFAULT_INPUTS);
  assert.equal(res.valid, true);
  assert.ok(res.breakEvenPaidRoi !== null);
  assert.ok(Math.abs(res.breakEvenPaidRoi - 1 / 0.3 / 0.8 / 0.9) < 1e-9);
  assert.equal(res.breakEvenPaidRoi.toFixed(2), '4.63');
  assert.equal(res.breakEvenPaidRoiTruncated, 4.62);
  // effective commission rate = 0.3 * 0.8 * 0.9 = 0.216 (21.6%)
  assert.ok(Math.abs(res.effectiveCommissionRate - 0.216) < 1e-9);
  // net break-even ROI = 1 / (0.3 * 0.9) = 3.7037...
  assert.ok(res.breakEvenNetRoi !== null);
  assert.equal(res.breakEvenNetRoi.toFixed(2), '3.70');
});

test('net profit is zero at exact break-even ROI and positive above it', () => {
  const exactRoi = 1 / 0.3 / 0.8 / 0.9;
  const atBreakEven = calculateCreatorRoi({
    commissionRate: 30,
    refundRate: 20,
    serviceFeeRate: 10,
    spend: 500,
    actualPaidRoi: exactRoi,
  });
  assert.ok(Math.abs(atBreakEven.netProfit) < 1e-6);
  assert.equal(atBreakEven.status, 'breakeven');

  const above = calculateCreatorRoi({
    commissionRate: 30,
    refundRate: 20,
    serviceFeeRate: 10,
    spend: 100,
    actualPaidRoi: 5.0,
  });
  // GMV = 500, netCommission = 500 * 0.216 = 108, profit = +8
  assert.ok(Math.abs(above.netCommission - 108) < 1e-6);
  assert.ok(Math.abs(above.netProfit - 8) < 1e-6);
  assert.equal(above.status, 'profit');
});

test('validates boundary inputs cleanly', () => {
  assert.equal(calculateCreatorRoi({ ...DEFAULT_INPUTS, commissionRate: 0 }).valid, false);
  assert.equal(calculateCreatorRoi({ ...DEFAULT_INPUTS, refundRate: 100 }).valid, false);
  assert.equal(calculateCreatorRoi({ ...DEFAULT_INPUTS, serviceFeeRate: 100 }).valid, false);
  assert.equal(calculateCreatorRoi({ ...DEFAULT_INPUTS, spend: 50 }).belowMinSpend, true);
});

test('lookup table, profit matrix, and CSV export work as expected', () => {
  const lookup = buildBreakEvenLookupTable(10);
  assert.equal(lookup.commissionCols.length, 8);
  assert.equal(lookup.refundRows.length, 9);

  const matrix = buildProfitMatrix(DEFAULT_INPUTS, 4.63);
  assert.equal(matrix.roiCols.length, 7);
  assert.ok(matrix.refundRows.includes(20));

  const sample: SavedRecord = {
    id: 'r1',
    name: '爆款, "A"',
    note: '测品期',
    createdAt: '2026-12-05 11:23',
    inputs: DEFAULT_INPUTS,
    snapshot: {
      breakEvenPaidRoi: 4.6296,
      breakEvenNetRoi: 3.7037,
      effectiveCommissionRatePct: 21.6,
      paidGmv: 500,
      netCommission: 108,
      netProfit: 8,
    },
  };
  const csv = exportRecordsToCsv([sample]);
  assert.ok(csv.includes('"爆款, ""A"""'));
  assert.ok(csv.includes('4.63'));
});
