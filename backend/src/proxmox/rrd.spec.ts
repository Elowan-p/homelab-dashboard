import { presentContainerMetrics, presentNodeMetrics } from './rrd.js';

describe('presentContainerMetrics', () => {
  it('convertit les unités : secondes en millisecondes, fraction de CPU en pourcentage', () => {
    expect(
      presentContainerMetrics([
        {
          time: 1_734_000_000,
          cpu: 0.0437,
          mem: 268_435_456.4,
          maxmem: 536_870_912,
          netin: 1_234.6,
          netout: 99.2,
        },
      ]),
    ).toEqual([
      {
        time: 1_734_000_000_000,
        cpuPercent: 4.4,
        memory: { usedBytes: 268_435_456, totalBytes: 536_870_912 },
        netInBytesPerSecond: 1_235,
        netOutBytesPerSecond: 99,
      },
    ]);
  });

  it('retire les points vides (conteneur arrêté) et garde l’ordre des autres', () => {
    const measured = {
      cpu: 0.5,
      mem: 1,
      maxmem: 2,
      netin: 0,
      netout: 0,
    };

    const points = presentContainerMetrics([
      { time: 60, ...measured },
      { time: 120 },
      { time: 180, ...measured },
    ]);

    expect(points.map((p) => p.time)).toEqual([60_000, 180_000]);
  });

  it('retire un point incomplet plutôt que de le tracer à 0', () => {
    expect(
      presentContainerMetrics([{ time: 60, cpu: 0.2, mem: 1, maxmem: 2 }]),
    ).toEqual([]);
  });

  it('garde un vrai 0 : un conteneur au repos n’est pas un point vide', () => {
    expect(
      presentContainerMetrics([
        { time: 60, cpu: 0, mem: 0, maxmem: 2, netin: 0, netout: 0 },
      ]),
    ).toHaveLength(1);
  });
});

describe('presentNodeMetrics', () => {
  it('lit la mémoire du nœud dans memused / memtotal', () => {
    expect(
      presentNodeMetrics([
        {
          time: 60,
          cpu: 0.125,
          memused: 4_000,
          memtotal: 16_000,
          netin: 10,
          netout: 20,
        },
        { time: 120 },
      ]),
    ).toEqual([
      {
        time: 60_000,
        cpuPercent: 12.5,
        memory: { usedBytes: 4_000, totalBytes: 16_000 },
        netInBytesPerSecond: 10,
        netOutBytesPerSecond: 20,
      },
    ]);
  });
});
