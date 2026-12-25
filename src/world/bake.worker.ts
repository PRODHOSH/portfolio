import { land, sea, type Job } from './bake';

/** Does one piece of arithmetic at a time and hands the numbers over without copying them. */
const port = self as unknown as {
  onmessage: (e: MessageEvent<Job>) => void;
  postMessage(v: unknown, give: Transferable[]): void;
};
port.onmessage = ({ data }) => {
  if ('sea' in data) {
    const d = sea(data.sea);
    return port.postMessage(d, [d.buffer]);
  }
  const g = land(data.land);
  port.postMessage(g, [g.pos.buffer, g.nor.buffer, g.col.buffer, g.idx.buffer]);
};
