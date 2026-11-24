// ABOUTME: Benchmark of the Trifid breaker on texts whose true period ranks fifth or sixth among the periods it tries.
// ABOUTME: Shows how many of the texts that only the last two finalists can reach are solved, and what a text costs.
// SPDX-FileCopyrightText: 2026 Michel Oosterhof
// SPDX-License-Identifier: BSD-3-Clause
import { it } from "vitest";
import { seededRng } from "../src/lib/anneal";
import {
  breakFractionation,
  DEFAULT_PERIODS,
  rankPeriods,
} from "../src/lib/solve-fractionation";
import { trifid } from "../src/lib/trifid";
import {
  ownTrials,
  plaintextSlice,
  randomKey,
  record,
  sameSymbols,
  TABLE,
} from "./trials";

const RANKS = [5, 6];

interface Trial {
  letters: number;
  period: number;
  repeat: number;
  rank: number;
  plain: string;
  ciphertext: string;
  rng: () => number;
}

// The texts of the fractionation-periods benchmark, of which those with the
// true period at one of RANKS are kept.
const trials: Trial[] = [];
for (const letters of [150, 200, 300]) {
  for (let period = 3; period <= 15; period += 1) {
    for (let repeat = 0; repeat < 20; repeat += 1) {
      const rng = seededRng(
        "trifid".length * 10000000 + letters * 10000 + period * 100 + repeat,
      );
      // That benchmark writes I for J in every plaintext, so this one does too.
      const plain = plaintextSlice(letters, rng).replace(/J/g, "I");
      const ciphertext = trifid(plain, randomKey(10, rng), period, "encrypt");
      const rank =
        rankPeriods(
          "trifid",
          ciphertext,
          DEFAULT_PERIODS,
          DEFAULT_PERIODS.length,
        ).indexOf(period) + 1;
      if (RANKS.includes(rank)) {
        trials.push({ letters, period, repeat, rank, plain, ciphertext, rng });
      }
    }
  }
}

it("Trifid breaker on texts with a low-ranked true period", () => {
  for (const trial of ownTrials(trials)) {
    const { letters, period, repeat, rank, plain, ciphertext, rng } = trial;
    const start = performance.now();
    const result = breakFractionation("trifid", ciphertext, TABLE, { rng });
    record("trifid-period-rank", {
      letters,
      period,
      repeat,
      rank,
      foundPeriod: result.period,
      english: result.english ? 1 : 0,
      accuracy: sameSymbols(result.plaintext, plain).toFixed(2),
      fitness: result.fitness.toFixed(2),
      seconds: ((performance.now() - start) / 1000).toFixed(1),
    });
  }
});
