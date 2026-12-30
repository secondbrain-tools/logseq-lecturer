import { setTimeout as wait } from 'node:timers/promises';
export async function installSchema(f) {
  await f.evaluate(() => {
    document.querySelector('#setup-primary').click();
  });
  await f.waitForFunction(
    () => {
      let b = document.querySelector('#confirm-install');
      return !b.disabled && !b.hidden;
    },
    {},
    { timeout: 30000 }
  );
  await wait(300);
  await f.evaluate(() => document.querySelector('#confirm-install').click());
  for (let i = 0; i < 360; i++) {
    await wait(5000);
    let s = await f.evaluate(() => [
      document.querySelector('#install-progress-status').textContent,
      document.querySelector('#install-progress-step').textContent,
      document.querySelector('#report').textContent.slice(-230),
    ]);
    console.log(...s);
    if (s[2].includes('Installation complete') || s[0].includes('complete')) break;
    if (s[0].includes('stopped')) throw Error(s[2]);
    if (i === 359) throw Error('Schema installation timed out');
  }
  await wait(2500);
}
