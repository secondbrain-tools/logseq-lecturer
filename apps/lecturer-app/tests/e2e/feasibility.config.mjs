import base from './playwright.config.mjs';
import {defineConfig} from '@playwright/test';
export default defineConfig({...base,testMatch:'**/feasibility.spec.mjs',testIgnore:[],outputDir:base.outputDir+'/feasibility'});
