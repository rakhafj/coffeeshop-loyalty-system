export const TATIDO = 'TATIDO';
export const CYCLE_LENGTH = TATIDO.length;

export function lettersAt(startIndex, count) {
  if (!Number.isInteger(startIndex) || startIndex < 0) {
    throw new Error('startIndex harus bilangan bulat tidak negatif');
  }
  if (!Number.isInteger(count) || count < 0) {
    throw new Error('count harus bilangan bulat tidak negatif');
  }

  const letters = [];
  for (let offset = 0; offset < count; offset += 1) {
    const position = startIndex + offset;
    letters.push(TATIDO[position % CYCLE_LENGTH]);
  }
  return letters;
}

export function progressAt(totalStamp) {
  if (!Number.isInteger(totalStamp) || totalStamp < 0) {
    throw new Error('totalStamp harus bilangan bulat tidak negatif');
  }
  return totalStamp % CYCLE_LENGTH;
}

export function rewardsEarnedAt(totalStamp) {
  if (!Number.isInteger(totalStamp) || totalStamp < 0) {
    throw new Error('totalStamp harus bilangan bulat tidak negatif');
  }
  return Math.floor(totalStamp / CYCLE_LENGTH);
}

export function saldoRewardAt(totalStamp, vouchersNotCancelled) {
  if (!Number.isInteger(vouchersNotCancelled) || vouchersNotCancelled < 0) {
    throw new Error('vouchersNotCancelled harus bilangan bulat tidak negatif');
  }
  return rewardsEarnedAt(totalStamp) - vouchersNotCancelled;
}

export function stampedPurchases(purchases) {
  let cursor = 0;
  return purchases.map((purchase) => {
    const letters = lettersAt(cursor, purchase.jumlahStamp);
    cursor += purchase.jumlahStamp;
    return { ...purchase, letters };
  });
}
