import base from './playwright.config.mjs';
import {defineConfig} from '@playwright/test';
export default defineConfig({...base,testDir:'./production-specs',testIgnore:[],outputDir:base.outputDir+'/production'});
