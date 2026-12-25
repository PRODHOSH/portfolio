/** True between 20 December and 1 January, wherever the visitor is. */
export const isSeason = (d = new Date()) =>
  (d.getMonth() === 11 && d.getDate() >= 20) || (d.getMonth() === 0 && d.getDate() === 1);
