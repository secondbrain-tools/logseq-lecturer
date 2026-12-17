import {test,expect} from '@playwright/test';
import {productionDataLifecycle} from '../data-lifecycle.mjs';
test('M2-07 production data lifecycle: discovery, dependencies, cancellation and real host restarts',async()=>{test.setTimeout(900000);const result=await productionDataLifecycle();expect(Object.values(result.checks).every(Boolean)).toBe(true);});
