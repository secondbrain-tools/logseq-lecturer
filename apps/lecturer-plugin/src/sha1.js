/**
 * SHA-1 for UUID v5 identity generation ONLY; not for passwords or authentication.
 * Pure byte operations avoid crypto.subtle, which is absent in some iframe origins.
 * Compared against node:crypto and published UUID vectors in tests/sha1.test.js.
 */
export function sha1(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('sha1 expects Uint8Array');
  const size = Math.ceil((bytes.length + 9) / 64) * 64;
  const data = new Uint8Array(size); data.set(bytes); data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(size - 8, Math.floor(bytes.length / 0x20000000), false);
  view.setUint32(size - 4, (bytes.length * 8) >>> 0, false);
  const rot = (n, bits) => (n << bits) | (n >>> (32 - bits));
  let h0=0x67452301, h1=0xefcdab89, h2=0x98badcfe, h3=0x10325476, h4=0xc3d2e1f0;
  const w = new Uint32Array(80);
  for (let offset=0; offset<size; offset+=64) {
    for (let t=0; t<16; t++) w[t] = view.getUint32(offset+t*4, false);
    for (let t=16; t<80; t++) w[t] = rot(w[t-3]^w[t-8]^w[t-14]^w[t-16],1);
    let a=h0, b=h1, c=h2, d=h3, e=h4;
    for (let t=0; t<80; t++) {
      let f, k;
      if (t<20) { f=(b&c)|(~b&d); k=0x5a827999; }
      else if (t<40) { f=b^c^d; k=0x6ed9eba1; }
      else if (t<60) { f=(b&c)|(b&d)|(c&d); k=0x8f1bbcdc; }
      else { f=b^c^d; k=0xca62c1d6; }
      const next = (rot(a,5)+f+e+k+w[t])>>>0;
      e=d; d=c; c=rot(b,30); b=a; a=next;
    }
    h0=(h0+a)>>>0; h1=(h1+b)>>>0; h2=(h2+c)>>>0; h3=(h3+d)>>>0; h4=(h4+e)>>>0;
  }
  const out = new Uint8Array(20), output = new DataView(out.buffer);
  [h0,h1,h2,h3,h4].forEach((v,i) => output.setUint32(i*4,v,false));
  return out;
}
