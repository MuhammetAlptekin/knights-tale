export function computeBossStats(level = 1, totalAttack = 25, totalDefense = 0) {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeAtk = Math.max(10, Math.floor(totalAttack));
  const safeDef = Math.max(0, Math.floor(totalDefense));

  // ~4.5x - 5x normal enemy HP (slime 45, skeleton 55, wolf 75)
  const maxHp = Math.round(
    330 + (safeLevel - 1) * 45 + Math.max(0, safeAtk - 25) * 3
  );
  const baseDamage = Math.round(22 + (safeLevel - 1) * 2 + safeDef * 0.25);

  return { maxHp, baseDamage };
}

export function getBossPhaseForRatio(hpRatio) {
  if (hpRatio <= 0.33) return 3;
  if (hpRatio <= 0.66) return 2;
  return 1;
}

export function computeFinalBossStats(level = 1, totalAttack = 25, totalDefense = 0) {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeAtk = Math.max(10, Math.floor(totalAttack));
  const safeDef = Math.max(0, Math.floor(totalDefense));

  const maxHp = Math.round(
    580 + (safeLevel - 1) * 65 + Math.max(0, safeAtk - 25) * 4.5
  );
  const baseDamage = Math.round(25 + (safeLevel - 1) * 2 + safeDef * 0.25);

  return { maxHp, baseDamage };
}
