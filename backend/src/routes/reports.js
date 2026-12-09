const express = require('express');
const { requireRole } = require('../middleware');
const { canManageProperty } = require('../lib/access');
const { propertyPerformance, portfolioPerformance, defaultRange } = require('../lib/performance');
const { isPeriod } = require('../lib/dates');
const { int, HttpError } = require('../lib/validate');
const { managedPropertyIds } = require('./properties');

function rangeFrom(query) {
  const d = defaultRange();
  const from = isPeriod(query.from) ? query.from : d.from;
  const to = isPeriod(query.to) ? query.to : d.to;
  return from <= to ? { from, to } : d;
}

module.exports = ({ db }) => {
  const r = express.Router();

  r.get('/reports', requireRole('owner', 'manager', 'admin'), async (req, res) => {
    const range = rangeFrom(req.query);
    const ids = await managedPropertyIds(db, req.user);
    const perf = await portfolioPerformance(db, ids, range.from, range.to);
    res.json({ range, totals: perf.totals, series: perf.series, disputedItems: perf.disputedItems,
      properties: perf.properties.map((p) => ({ id: p.property.id, name: p.property.name, district: p.property.district, units: p.units.length, totals: p.totals })) });
  });

  r.get('/reports/property/:id', requireRole('owner', 'manager', 'admin'), async (req, res) => {
    const id = int(req.params.id);
    if (!id || !(await canManageProperty(db, req.user, id))) throw new HttpError(404, 'Property not found.');
    const range = rangeFrom(req.query);
    const perf = await propertyPerformance(db, id, range.from, range.to);
    res.json({ range, ...perf });
  });

  return r;
};
